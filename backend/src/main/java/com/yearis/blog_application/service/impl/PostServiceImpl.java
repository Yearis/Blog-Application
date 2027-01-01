package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.Save;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.event.PostCreatedEvent;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.exception.UnAuthenticatedException;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.payload.request.PostRequest;
import com.yearis.blog_application.payload.request.PostUpdateRequest;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.repository.*;
import com.yearis.blog_application.service.HistoryService;
import com.yearis.blog_application.service.NotificationService;
import com.yearis.blog_application.service.PostService;
import com.yearis.blog_application.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import org.springframework.data.domain.Pageable;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PostServiceImpl implements PostService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final LikeRepository likeRepository;
    private final PostMapper postMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final NotificationService notificationService;
    private final RecommendationService recommendationService;
    private final SaveRepository saveRepository;
    private final HistoryService historyService;
    private final FollowRepository followRepository;

    // get our current user
    private User currentUser() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new UnAuthenticatedException("User is not authenticated");
        }

        String usernameOrEmail = authentication.getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    private Optional<User> getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        String usernameOrEmail = authentication.getName();
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail);
    }

    private PostResponse toPostResponse(Post post, User viewer) {
        PostResponse response = postMapper.mapToResponse(post);
        if (post.isDeleted() && post.getAuthor() != null && viewer != null) {
            boolean isOwner = viewer.getId().equals(post.getAuthor().getId());
            boolean isAdmin = viewer.getRoles().stream()
                    .anyMatch(r -> r.getName().equals("ROLE_ADMIN") || r.getName().equals("ROLE_SUPER_ADMIN"));
            if (isOwner || isAdmin) {
                response.setContent(post.getContent());
            }
        }
        if (viewer != null) {
            int userVote = likeRepository.findByUserAndPost(viewer, post)
                    .map(Like::getVoteValue)
                    .orElse(0);
            response.setUserVote(userVote);
            response.setLiked(userVote == 1);
            response.setSaved(saveRepository.findByUserAndPost(viewer, post).isPresent());
        }
        if (post.getAuthor() != null) {
            Long followers = followRepository.countFollowersByUserId(post.getAuthor().getId());
            response.setAuthorFollowersCount(followers != null ? followers : 0L);
        }
        return response;
    }

    /// --- CRUD Operations ---

    /// C: Create/Save

    @Override
    @Transactional
    public PostResponse createPost(PostRequest postRequest) {

        User currentUser = currentUser();

        // we map our request DTO to our entity from the request that was received
        Post post = postMapper.mapToEntity(postRequest);

        // now we link the user to the post
        post.setAuthor(currentUser);

        // we save our post to database
        Post newPost = postRepository.save(post);

        Like firstLike = new Like();
        firstLike.setUser(currentUser);
        firstLike.setPost(newPost);

        // and we don't set the comment as this like is only for post

        likeRepository.save(firstLike);

        String contentToEmbed = newPost.getTitle() + " " + newPost.getContent();
        eventPublisher.publishEvent(new PostCreatedEvent(newPost.getId(), currentUser.getId(), contentToEmbed));

        return toPostResponse(newPost, currentUser);
    }

    /// R: Read/Find/Get

    // finding a post by its ID
    @Override
    @Transactional
    public PostResponse findPostById(Long id) {

        // we find the post if it doesn't exist, we throw an error
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", id));

        historyService.createHistory(post.getId());

        User viewer = getAuthenticatedUser().orElse(null);
        return toPostResponse(post, viewer);
    }

    // finding a post by its Title
    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> findPostByTitle(String title, int pageNo, int pageSize) {

        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Post> posts = postRepository.findByTitleContaining(title, pageable);

        User viewer = getAuthenticatedUser().orElse(null);
        return posts.stream()
                .map(post -> toPostResponse(post, viewer))
                .collect(Collectors.toList());
    }

    /// U: Update

    // update an already existing post
    @Override
    @Transactional
    public PostResponse updatePost(PostUpdateRequest postUpdateRequest, Long id) {

        // here a new DTO has been sent with the updated info, so we just update that in
        // our og post
        // we find the post if it doesn't exist, we throw an error
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", id));

        // now we check that does user even has authority to update post
        User currentUser = currentUser();

        User owner = post.getAuthor();

        if (!currentUser.equals(owner)) {

            throw new UnauthorizedAccessException("Unauthorized Access!");
        }

        if (postUpdateRequest.getContent() != null) {

            if (postUpdateRequest.getContent().trim().isEmpty()) {

                throw new BadRequestException("Post content cannot be empty");
            }

            post.setContent(postUpdateRequest.getContent());
        }

        post.setEdited(true);

        // save/update the new post
        Post updatedPost = postRepository.save(post);

        // when updated then too we change the vector
        String contentToEmbed = updatedPost.getTitle() + " " + updatedPost.getContent();
        recommendationService.savePostVector(updatedPost.getId(), contentToEmbed);

        return toPostResponse(updatedPost, currentUser);
    }

    /// D: Delete

    // delete a post
    @Override
    @Transactional
    public void deletePost(Long id) {

        // 1st, we check if the post to be deleted exists or not
        // if it doesn't exist, we throw an error
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", id));

        User currentUser = currentUser();
        User owner = post.getAuthor();

        boolean isOwner = currentUser.equals(owner);
        boolean isAdmin = currentUser.getRoles().stream().anyMatch(role -> role.getName().equals("ROLE_ADMIN"));

        // as an admin should be allowed to delete inappropriate posts
        if (!isOwner && !isAdmin) {

            throw new UnauthorizedAccessException("Unauthorized Access!");
        }

        if (isAdmin && !isOwner) {
            // send a notification to author
            if (owner != null) {
                notificationService.createNotification(currentUser.getId(), owner.getId(), post.getId(),
                        NotificationType.DELETED);
            }
        } else {
            post.setContent("[deleted by user]");
            post.setAuthor(null);
        }

        post.setDeleted(true);
        postRepository.save(post);

        // we delete the vector for this post so it won't be recommended
        recommendationService.deletePostVector(id);
    }

    @Override
    @Transactional
    public void restorePost(Long id) {
        // 1. Bypass SQL restriction to mark it active
        postRepository.restorePostById(id);

        // 2. Fetch the restored post to recreate its vector
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", id));

        String contentToEmbed = post.getTitle() + " " + post.getContent();
        recommendationService.savePostVector(post.getId(), contentToEmbed);
    }

    /// --- Custom Methods ---

    // to get all the posts created by user
    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> findPostByUserId(Long userId, int pageNo, int pageSize) {

        // get the user who's posts we wanna see
        User targetUser = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        // this is so that if the one requesting is an admin they should be allowed to see
        User viewer = getAuthenticatedUser().orElse(null);

        if (!targetUser.isPostsVisible()) {
            // one should be able to see their own posts
            boolean isOwner = viewer != null && viewer.getId().equals(targetUser.getId());

            boolean isAdmin = viewer != null && viewer.getRoles().stream()
                .anyMatch(r -> r.getName().equals("ROLE_ADMIN") || r.getName().equals("ROLE_SUPER_ADMIN"));

            // if neither owner nor admin then u have no permission to see
            if (!isOwner && !isAdmin) {
                return List.of();
            }
        }

        // in this method we don't check if our current user is same as the userId user
        // as a users posts are public
        // the user doesn't even have to be logged in for this method

        // sorting and breaking the posts into pages
        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        // now we find the posts created by our currentUser
        Page<Post> userPosts = postRepository.findByAuthorId(userId, pageable);
        
        return userPosts.stream()
                .map(post -> toPostResponse(post, viewer))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> findLikedPostsByUserId(Long userId, int pageNo, int pageSize) {

        // get current user
        User currentUser = currentUser();

        // here we check if our current user's id is same as what's being passed in the
        // methods
        if (!currentUser.getId().equals(userId)) {

            throw new UnauthorizedAccessException("Unauthorized access");
        }

        // sorting and breaking the posts into pages
        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Like> likedPosts = likeRepository.findByUserIdAndPostIsNotNull(userId, pageable);

        return likedPosts.stream()
                .map(like -> toPostResponse(like.getPost(), currentUser))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> findSavedPostsByUserId(Long userId, int pageNo, int pageSize) {

        User currentUser = currentUser();

        if (!currentUser.getId().equals(userId)) {

            throw new UnauthorizedAccessException("Unauthorized access");
        }

        Sort sort = Sort.by("createdAt").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Save> savedPost = saveRepository.findByUserIdAndPostIsNotNull(userId, pageable);

        return savedPost.stream()
                .map(save -> toPostResponse(save.getPost(), currentUser))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> getGlobalFeed(int pageNo, int pageSize) {

        Pageable pageable = PageRequest.of(pageNo, pageSize);

        Page<Post> posts = postRepository.getGlobalFeed(pageable);

        User viewer = getAuthenticatedUser().orElse(null);
        return posts.stream()
                .map(post -> toPostResponse(post, viewer))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> getPersonalFeed(int pageNo, int pageSize) {

        // get current user
        User currentUser = currentUser();

        Pageable pageable = PageRequest.of(pageNo, pageSize);

        Page<Post> posts = postRepository.getPersonalFeedByFollowers(currentUser.getId(), pageable);

        User viewer = getAuthenticatedUser().orElse(null);
        return posts.stream()
                .map(post -> toPostResponse(post, viewer))
                .toList();
    }

}
