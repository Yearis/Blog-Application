package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.History;
import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.repository.HistoryRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.HistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HistoryServiceImpl implements HistoryService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final HistoryRepository historyRepository;
    private final LikeRepository likeRepository;
    private final SaveRepository saveRepository;
    private final PostMapper postMapper;

    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(()-> new UsernameNotFoundException("User not found"));
    }

    @Override
    @Transactional
    public void createHistory(Long postId) {

        org.springframework.security.core.Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return; 
        }

        User currentUser = currentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        History history= historyRepository.findByUserIdAndPostId(currentUser.getId(), post.getId())
                .orElseGet(() -> {
                    History newHistory = new History();
                    newHistory.setUser(currentUser);
                    newHistory.setPost(post);

                    return newHistory;
                });

        // now we can simply set the last visited date
        history.setLastVisited(LocalDateTime.now());

        historyRepository.save(history);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> getUserHistory() {

        User currentUser = currentUser();

        Sort sort = Sort.by("lastVisited").descending();

        Pageable pageable = PageRequest.of(0, 150, sort);

        Page<Post> posts = historyRepository.getHistoryByUser_Id(currentUser.getId(), pageable);

        return posts.stream()
                .map(post -> {
                    PostResponse response = postMapper.mapToResponse(post);
                    int userVote = likeRepository.findByUserAndPost(currentUser, post)
                            .map(Like::getVoteValue)
                            .orElse(0);
                    response.setUserVote(userVote);
                    response.setLiked(userVote == 1);
                    response.setSaved(saveRepository.findByUserAndPost(currentUser, post).isPresent());
                    return response;
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Long> getRecentlyViewedPostIds() {

        User currentUser = currentUser();

        Sort sort = Sort.by("lastVisited").descending();

        // we'll do this for getting recommendation for last 50 posts
        Pageable pageable = PageRequest.of(0, 50, sort);

        return historyRepository.getPostIdsOfLastViewed(currentUser.getId(), pageable);
    }
}
