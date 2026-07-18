package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.Save;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.SaveService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SaveServiceImpl implements SaveService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final SaveRepository saveRepository;
    private final CommentRepository commentRepository;

    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Override
    @Transactional
    public void toggleSavePost(Long postId) {

        User currentUser = currentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        if (post.isDeleted()) {
            throw new BadRequestException("Cannot save a deleted post");
        }

        // we check if user has already saved the post or not
        Optional<Save> savedPost = saveRepository.findByUserAndPost(currentUser, post);

        if (savedPost.isEmpty()) {

            Save save = new Save();
            save.setUser(currentUser);
            save.setPost(post);

            saveRepository.save(save);
        } else {

            saveRepository.delete(savedPost.get());
        }
    }

    @Override
    @Transactional
    public void toggleSaveComment(Long postId, Long commentId) {

        User currentUser = currentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "comment Id", commentId));

        if (comment.isDeleted()) {
            throw new BadRequestException("Cannot save a deleted comment");
        }

        if (!comment.getPost().getId().equals(post.getId())) {

            throw new BadRequestException("Comment doesn't belong to the post");
        }

        Optional<Save> savedComment = saveRepository.findByUserAndComment(currentUser, comment);

        if (savedComment.isEmpty()) {

            Save save = new Save();
            save.setUser(currentUser);
            save.setComment(comment);

            saveRepository.save(save);
        } else {
            saveRepository.delete(savedComment.get());
        }
    }
}
