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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SaveServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private SaveRepository saveRepository;
    @Mock
    private CommentRepository commentRepository;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private SaveServiceImpl saveService;

    @BeforeEach
    void setUp() {
        saveService = new SaveServiceImpl(userRepository, postRepository, saveRepository, commentRepository);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testSavePostSuccess() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(saveRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> saveService.toggleSavePost(10L));

        verify(saveRepository, times(1)).save(any(Save.class));
    }

    @Test
    void testUnsavePostSuccess() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setDeleted(false);

        Save existingSave = new Save();
        existingSave.setUser(currentUser);
        existingSave.setPost(post);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(saveRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.of(existingSave));

        assertDoesNotThrow(() -> saveService.toggleSavePost(10L));

        verify(saveRepository, times(1)).delete(existingSave);
    }

    @Test
    void testSavePost_PostNotFound() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> saveService.toggleSavePost(10L));
    }

    @Test
    void testSaveDeletedPostThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setDeleted(true);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        assertThrows(BadRequestException.class, () -> saveService.toggleSavePost(10L));
    }

    @Test
    void testSaveCommentSuccess() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(post);
        comment.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));
        when(saveRepository.findByUserAndComment(currentUser, comment)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> saveService.toggleSaveComment(10L, 20L));

        verify(saveRepository, times(1)).save(any(Save.class));
    }

    @Test
    void testUnsaveCommentSuccess() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(post);
        comment.setDeleted(false);

        Save existingSave = new Save();
        existingSave.setUser(currentUser);
        existingSave.setComment(comment);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));
        when(saveRepository.findByUserAndComment(currentUser, comment)).thenReturn(Optional.of(existingSave));

        assertDoesNotThrow(() -> saveService.toggleSaveComment(10L, 20L));

        verify(saveRepository, times(1)).delete(existingSave);
    }

    @Test
    void testSaveComment_PostNotFound() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> saveService.toggleSaveComment(10L, 20L));
    }

    @Test
    void testSaveComment_CommentNotFound() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> saveService.toggleSaveComment(10L, 20L));
    }

    @Test
    void testSaveComment_CommentDeleted() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(post);
        comment.setDeleted(true);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));

        assertThrows(BadRequestException.class, () -> saveService.toggleSaveComment(10L, 20L));
    }

    @Test
    void testSaveComment_CommentNotBelongToPost() {
        User currentUser = new User();
        currentUser.setUsername("saver");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Post otherPost = new Post();
        otherPost.setId(11L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(otherPost);
        comment.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));

        assertThrows(BadRequestException.class, () -> saveService.toggleSaveComment(10L, 20L));
    }
}
