package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.HistoryService;
import com.yearis.blog_application.service.RecommendationService;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RecommendationServiceImpl implements RecommendationService {

    private final UserRepository userRepository;
    private final RestClient huggingFaceClient;
    private final RestClient qdrantClient;
    private final PostRepository postRepository;
    private final LikeRepository likeRepository;
    private final SaveRepository saveRepository;
    private final PostMapper postMapper;
    private final HistoryService historyService;

    private PostResponse toPostResponse(Post post, User viewer) {
        PostResponse response = postMapper.mapToResponse(post);
        if (viewer != null) {
            int userVote = likeRepository.findByUserAndPost(viewer, post)
                    .map(Like::getVoteValue)
                    .orElse(0);
            response.setUserVote(userVote);
            response.setLiked(userVote == 1);
            response.setSaved(saveRepository.findByUserAndPost(viewer, post).isPresent());
        }
        return response;
    }

    private User currentUser() {
        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @PostConstruct
    public void init() {

        // we check if the qdrant has all the data or not
        try {
            // if it has we don't need to do anything

            qdrantClient.get()
                    .uri("/collections/posts")
                    .retrieve().toBodilessEntity();
            log.info("Qdrant collection 'posts' verified.");
        } catch (Exception e) {

            // if it doesnt we create it

            String payload = """
                {
                    "vectors": {
                        "size": 384,
                        "distance": "Cosine"
                    }
                }
            """;

            qdrantClient.put()
                    .uri("/collections/posts")
                    .body(payload)
                    .retrieve().toBodilessEntity();

            log.info("Qdrant collection 'posts' created successfully.");

            CompletableFuture.runAsync(this::existingPostSync);
        }
    }

    private void existingPostSync() {

        log.info("Synchronizing the posts...");

        List<Post> posts  = postRepository.findAll();

        for (Post post : posts) {

            if (post.getAuthor() == null || post.isDeleted() ||
                    "[deleted by user]".equals(post.getContent()) ||
                    "[removed by admin]".equals(post.getContent())) {
                log.info("Skipping soft-deleted post ID: {} during sync.", post.getId());
                continue;
            }

            try {
                String content = post.getTitle() + " " + post.getContent();
                savePostVector(post.getId(), content);
            } catch (Exception e) {
                log.error("Failed to sync post ID: {} to Qdrant", post.getId(), e);
            }

        }
        log.info("Synchronization complete. Synced {} posts.", posts.size());
    }

    @SuppressWarnings("unchecked")
    private List<Double> getAverageVectorOfPosts(List<Long> postIds) {

        List<Double> ans = new ArrayList<>();

        if (postIds == null || postIds.isEmpty()) {
            return ans;
        }

        String jsonBody = String.format("""
                {
                    "ids": %s,
                    "with_vector": true
                }
            """, postIds);

        Map<String, Object> postsPoints = qdrantClient.post()
                .uri("/collections/posts/points")
                .body(jsonBody)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });

        // now we calc avg
        if (postsPoints != null && postsPoints.containsKey("result")) {

            List<Map<String, Object>> result = (List<Map<String, Object>>) postsPoints.get("result");

            double[] sum = new double[384];
            int count = 0;

            // each list have a map with key "vector"
            for (Map<String, Object> vector : result) {

                if (vector.containsKey("vector")) {

                    List<Number> vectorValue = (List<Number>) vector.get("vector");

                    for (int i = 0; i < vectorValue.size(); i++) {
                        double vecSum = vectorValue.get(i).doubleValue();
                        sum[i] += vecSum;
                    }
                    count++;
                }
            }

            if (count == 0) {
                return ans;
            }

            int finalCount = count;
            ans = Arrays.stream(sum)
                    .map(s -> s/ finalCount)
                    .boxed()
                    .toList();
        }

        return ans;
    }

    @SuppressWarnings("unchecked")
    private List<Long> getCandidatePostFromQuadrant(List<Double> vector, int limit) {

        List<Long> postIds = new ArrayList<>();

        String jsonBody = String.format("""
                {
                    "vector": %s,
                    "limit": %d,
                    "with_payload": false
                }
            """, vector, limit);

        Map<String, Object> candidatePosts = qdrantClient.post()
                .uri("/collections/posts/points/search")
                .body(jsonBody)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });

        if (candidatePosts != null && candidatePosts.containsKey("result")) {

            List<Map<String, Object>> result = (List<Map<String, Object>>) candidatePosts.get("result");

            for (Map<String, Object> id : result) {

                if (id.containsKey("id")) {
                    postIds.add(((Number) id.get("id")).longValue());
                }
            }
        }

        return postIds;
    }

    private List<PostResponse> generateHybridRecommendations(int pageNo, int pageSize) {

        User currentUser = currentUser();

        // we need the id's of liked posts by user
        List<Long> likedPosts = likeRepository.findLikedPostIdsByUserId(currentUser.getId());

        // we need the id's of post by creators that the user follow
        List<Long> followedCreatorsPost = postRepository.findPostIdsByFollowedCreators(currentUser.getId());

        // ids of the recent 50 viewed posts
        List<Long> viewedPosts = historyService.getRecentlyViewedPostIds();

        // now we calculate the avg vectors of such posts
        List<Double> likesVector = getAverageVectorOfPosts(likedPosts);

        List<Double> followingVector = getAverageVectorOfPosts(followedCreatorsPost);

        List<Double> viewsVector = getAverageVectorOfPosts(viewedPosts);

        List<List<Double>> eligibleVectors = new ArrayList<>();
        if (likesVector != null && !likesVector.isEmpty()) eligibleVectors.add(likesVector);
        if (followingVector != null && !followingVector.isEmpty()) eligibleVectors.add(followingVector);
        if (viewsVector != null && !viewsVector.isEmpty()) eligibleVectors.add(viewsVector);

        List<Double> finalVector = new ArrayList<>();

        if (eligibleVectors.isEmpty()) {

            // fresh acc we use our global feed
            Pageable pageable = PageRequest.of(pageNo, pageSize);
            return postRepository.getGlobalFeed(pageable).stream()
                    .map(post -> toPostResponse(post, currentUser))
                    .toList();
        } else {

            for (int i = 0; i < 384; i++) {
                double sum = 0.0;
                for (List<Double> vectors : eligibleVectors) {
                    sum += vectors.get(i);
                }
                finalVector.add(sum / eligibleVectors.size());
            }
        }

        // can be changed
        int limit = 150;

        List<Long> candidateIds = getCandidatePostFromQuadrant(finalVector, limit);

        if (candidateIds.isEmpty()) {
            Pageable pageable = PageRequest.of(pageNo, pageSize);
            return postRepository.getGlobalFeed(pageable).stream()
                    .map(post -> toPostResponse(post, currentUser))
                    .toList();
        }

        List<Post> rankedPosts = postRepository.getRecommendationsByIds(candidateIds, currentUser.getId());

        // paginate the posts
        int start = pageNo * pageSize;

        if (start >= rankedPosts.size()) return Collections.emptyList();

        int end = Math.min(start + pageSize, rankedPosts.size());

        List<Post> paginatedPost = rankedPosts.subList(start, end);

        return paginatedPost.stream()
                .map(post -> toPostResponse(post, currentUser))
                .toList();
    }

    // CRUD

    @Override
    @Async
    @Transactional
    public void savePostVector(Long postId, String text) {

        List<Double> vector = getVector(text);

        String jsonBody = String.format("""
            {
                "points": [
                    {
                        "id": %d,
                        "vector": %s
                    }
                ]
            }
        """, postId, vector.toString());


        qdrantClient.put()
                .uri("/collections/posts/points")
                .body(jsonBody)
                .retrieve().toBodilessEntity();
    }

    @Override
    @Transactional
    public List<Double> getVector(String postTitle) {

        Map<String, String> payload = Map.of("inputs", postTitle);

        return huggingFaceClient.post()
                .body(payload)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
    }

    @Override
    @Async
    @Transactional
    public void deletePostVector(Long postId) {

        // send the arr of vectors we wanna delete
        String jsonBody = String.format("{\"points\": [%d]}", postId);

        qdrantClient.post()
                .uri("/collections/posts/points/delete")
                .body(jsonBody)
                .retrieve().toBodilessEntity();

    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> getRecommendationFeed(int pageNo, int pageSize) {
        SecurityContext context = SecurityContextHolder.getContext();
        try {
            return CompletableFuture.supplyAsync(() -> {
                SecurityContextHolder.setContext(context);
                try {
                    return generateHybridRecommendations(pageNo, pageSize);
                } finally {
                    SecurityContextHolder.clearContext();
                }
            })
                    .orTimeout(1500, TimeUnit.MILLISECONDS)
                    .join();
        } catch (Exception e) {

            log.error("AI recommendations failed or timed out falling back to personal feed.", e);
            User currentUser = currentUser();
            org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(pageNo, pageSize);
            return postRepository.getPersonalFeedByFollowers(currentUser.getId(), pageable).stream()
                    .map(post -> toPostResponse(post, currentUser))
                    .toList();
        }
    }

}
