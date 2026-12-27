package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.payload.response.LikeResponse;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.LikeService;
import com.yearis.blog_application.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class LikeServiceImpl implements LikeService {

    private final LikeRepository likeRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final NotificationService notificationService;

    // to get our current user
    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Override
    @Transactional
    public LikeResponse toggleLikePost(Long postId) {
        return votePost(postId, 1);
    }

    @Override
    @Transactional
    public LikeResponse toggleUnlikePost(Long postId) {
        return votePost(postId, -1);
    }

    private LikeResponse votePost(Long postId, int voteValue) {

        User currentUser = currentUser();

        Post targetPost = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        if (targetPost.isDeleted()) {
            throw new BadRequestException("Cannot vote on a deleted post");
        }

        Optional<Like> existing = likeRepository.findByUserAndPost(currentUser, targetPost);

        int newUserVote;

        if (existing.isEmpty()) {
            Like like = new Like();
            like.setUser(currentUser);
            like.setPost(targetPost);
            like.setVoteValue(voteValue);
            likeRepository.save(like);

            targetPost.setLikes(targetPost.getLikes() + voteValue);
            newUserVote = voteValue;
        } else {
            Like existingLike = existing.get();

            if (existingLike.getVoteValue() == voteValue) {
                // Clicking the same vote again removes it (back to 0)
                likeRepository.delete(existingLike);

                targetPost.setLikes(targetPost.getLikes() - voteValue);

                newUserVote = 0;
            } else if (existingLike.getVoteValue() == -voteValue) {
                // Switching +1 <-> -1 shifts score by 2
                existingLike.setVoteValue(voteValue);

                likeRepository.save(existingLike);

                targetPost.setLikes(targetPost.getLikes() + (voteValue * 2));
                
                newUserVote = voteValue;
            } else {
                // Safety fallback if a legacy row had vote_value = 0
                existingLike.setVoteValue(voteValue);
                likeRepository.save(existingLike);
                targetPost.setLikes(targetPost.getLikes() + voteValue);
                newUserVote = voteValue;
            }
        }

        if (newUserVote == 1) {
            int currentLikes = targetPost.getLikes();

            if (currentLikes > 0 && currentLikes % 5 == 0 && currentLikes > targetPost.getLastNotifiedLikeMilestone()) {
                if (targetPost.getAuthor() != null && !currentUser.getId().equals(targetPost.getAuthor().getId())) {
                    notificationService.createNotification(
                            currentUser.getId(),
                            targetPost.getAuthor().getId(),
                            postId,
                            NotificationType.LIKE_POST
                    );
                }

                targetPost.setLastNotifiedLikeMilestone(currentLikes);
            }
        }

        postRepository.save(targetPost);

        return new LikeResponse(newUserVote, newUserVote == 1, targetPost.getLikes());
    }

    @Override
    @Transactional
    public LikeResponse toggleLikeComment(Long postId, Long commentId) {
        return voteComment(postId, commentId, 1);
    }

    @Override
    @Transactional
    public LikeResponse toggleUnlikeComment(Long postId, Long commentId) {
        return voteComment(postId, commentId, -1);
    }

    private LikeResponse voteComment(Long postId, Long commentId, int voteValue) {

        User currentUser = currentUser();

        Comment targetComment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "comment Id", commentId));

        if (targetComment.isDeleted()) {
            throw new BadRequestException("Cannot vote on a deleted comment");
        }

        if (!targetComment.getPost().getId().equals(postId)) {
            throw new BadRequestException("Comment doesn't belong to the post");
        }

        Optional<Like> existing = likeRepository.findByUserAndComment(currentUser, targetComment);
        int newUserVote;

        if (existing.isEmpty()) {
            Like like = new Like();
            like.setUser(currentUser);
            like.setComment(targetComment);
            like.setVoteValue(voteValue);
            likeRepository.save(like);

            targetComment.setLikes(targetComment.getLikes() + voteValue);
            newUserVote = voteValue;
        } else {
            Like existingLike = existing.get();
            if (existingLike.getVoteValue() == voteValue) {
                // Clicking the same vote again removes it (back to 0)
                likeRepository.delete(existingLike);
                targetComment.setLikes(targetComment.getLikes() - voteValue);
                newUserVote = 0;
            } else if (existingLike.getVoteValue() == -voteValue) {
                // Switching +1 <-> -1 shifts score by 2
                existingLike.setVoteValue(voteValue);
                likeRepository.save(existingLike);
                targetComment.setLikes(targetComment.getLikes() + (voteValue * 2));
                newUserVote = voteValue;
            } else {
                // Safety fallback if a legacy row had vote_value = 0
                existingLike.setVoteValue(voteValue);
                likeRepository.save(existingLike);
                targetComment.setLikes(targetComment.getLikes() + voteValue);
                newUserVote = voteValue;
            }
        }

        if (newUserVote == 1) {
            int currentLikes = targetComment.getLikes();
            if (currentLikes > 0 && currentLikes % 5 == 0 && currentLikes > targetComment.getLastNotifiedLikeMilestone()) {
                if (targetComment.getAuthor() != null && !currentUser.getId().equals(targetComment.getAuthor().getId())) {
                    notificationService.createNotification(
                            currentUser.getId(),
                            targetComment.getAuthor().getId(),
                            commentId,
                            NotificationType.LIKE_COMMENT
                    );
                }
                targetComment.setLastNotifiedLikeMilestone(currentLikes);
            }
        }

        commentRepository.save(targetComment);

        return new LikeResponse(newUserVote, newUserVote == 1, targetComment.getLikes());
    }
}
