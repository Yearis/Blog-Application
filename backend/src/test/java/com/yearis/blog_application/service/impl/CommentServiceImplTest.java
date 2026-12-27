package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.Role;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.CommentMapper;
import com.yearis.blog_application.payload.request.CommentRequest;
import com.yearis.blog_application.payload.response.CommentResponse;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommentServiceImplTest {

    @Mock
    private CommentRepository commentRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private LikeRepository likeRepository;
    @Mock
    private CommentMapper commentMapper;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SaveRepository saveRepository;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private CommentServiceImpl commentService;

    @BeforeEach
    void setUp() {
        commentService = new CommentServiceImpl(commentRepository, postRepository, userRepository, likeRepository, commentMapper, notificationService, saveRepository);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        if (user.getRoles() == null) {
            user.setRoles(Set.of());
        }
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testCreateCommentSuccess() {
        User currentUser = new User();
        currentUser.setUsername("commenter");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        CommentRequest request = new CommentRequest();
        request.setBody("Hello world");

        Comment comment = new Comment();
        when(commentMapper.mapToEntity(request)).thenReturn(comment);
        when(commentRepository.save(comment)).thenReturn(comment);
        when(commentMapper.mapToResponse(comment)).thenReturn(new CommentResponse());

        commentService.createComment(10L, request);

        verify(commentRepository, times(1)).save(comment);
        verify(likeRepository, times(1)).save(any(Like.class));
    }

    @Test
    void testCreateCommentWithParentSuccess() {
        User currentUser = new User();
        currentUser.setUsername("commenter");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment parent = new Comment();
        parent.setId(100L);
        parent.setPost(post);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(parent));

        CommentRequest request = new CommentRequest();
        request.setBody("Reply comment");
        request.setParentId(100L);

        Comment comment = new Comment();
        when(commentMapper.mapToEntity(request)).thenReturn(comment);
        when(commentRepository.save(comment)).thenReturn(comment);
        when(commentMapper.mapToResponse(comment)).thenReturn(new CommentResponse());

        commentService.createComment(10L, request);

        assertEquals(parent, comment.getParent());
        verify(commentRepository, times(1)).save(comment);
    }

    @Test
    void testCreateCommentParentPostMismatchThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("commenter");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Post otherPost = new Post();
        otherPost.setId(20L);

        Comment parent = new Comment();
        parent.setId(100L);
        parent.setPost(otherPost);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(parent));

        CommentRequest request = new CommentRequest();
        request.setBody("Reply comment");
        request.setParentId(100L);

        Comment comment = new Comment();
        when(commentMapper.mapToEntity(request)).thenReturn(comment);

        assertThrows(BadRequestException.class, () -> commentService.createComment(10L, request));
    }

    @Test
    void testGetCommentByIdSuccess() {
        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(100L);
        comment.setPost(post);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(comment));

        commentService.getCommentById(10L, 100L);

        verify(commentMapper, times(1)).mapToResponse(comment);
    }

    @Test
    void testGetCommentByIdMismatchThrowsException() {
        Post post = new Post();
        post.setId(10L);

        Post otherPost = new Post();
        otherPost.setId(20L);

        Comment comment = new Comment();
        comment.setId(100L);
        comment.setPost(otherPost);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(comment));

        assertThrows(BadRequestException.class, () -> commentService.getCommentById(10L, 100L));
    }

    @Test
    void testUpdateCommentSuccess() {
        User author = new User();
        author.setUsername("author");
        mockCurrentUser(author);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(100L);
        comment.setPost(post);
        comment.setAuthor(author);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(comment));
        when(commentRepository.save(comment)).thenReturn(comment);
        when(commentMapper.mapToResponse(comment)).thenReturn(new CommentResponse());

        CommentRequest request = new CommentRequest();
        request.setBody("Updated text");

        commentService.updateComment(10L, 100L, request);

        assertEquals("Updated text", comment.getBody());
        assertTrue(comment.isEdited());
        verify(commentRepository, times(1)).save(comment);
    }

    @Test
    void testUpdateCommentUnauthorizedThrowsException() {
        User otherUser = new User();
        otherUser.setUsername("other");
        mockCurrentUser(otherUser);

        User author = new User();
        author.setUsername("author");

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(100L);
        comment.setPost(post);
        comment.setAuthor(author);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(comment));

        CommentRequest request = new CommentRequest();
        request.setBody("Updated text");

        assertThrows(UnauthorizedAccessException.class, () -> commentService.updateComment(10L, 100L, request));
    }

    @Test
    void testDeleteCommentByAuthorSuccess() {
        User author = new User();
        author.setUsername("author");
        mockCurrentUser(author);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(100L);
        comment.setPost(post);
        comment.setAuthor(author);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(comment));

        commentService.deleteComment(10L, 100L);

        assertEquals("[deleted by user]", comment.getBody());
        assertNull(comment.getAuthor());
        assertTrue(comment.isDeleted());
        verify(commentRepository, times(1)).save(comment);
    }

    @Test
    void testDeleteCommentByAdminSuccess() {
        User admin = new User();
        admin.setId(1L);
        admin.setUsername("admin");
        Role adminRole = new Role();
        adminRole.setName("ROLE_ADMIN");
        admin.setRoles(Set.of(adminRole));
        mockCurrentUser(admin);

        User author = new User();
        author.setId(2L);
        author.setUsername("author");

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(100L);
        comment.setPost(post);
        comment.setAuthor(author);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(100L)).thenReturn(Optional.of(comment));

        commentService.deleteComment(10L, 100L);

        assertTrue(comment.isDeleted());
        verify(notificationService, times(1)).createNotification(1L, 2L, 100L, NotificationType.DELETED);
        verify(commentRepository, times(1)).save(comment);
    }

    @Test
    void testRestoreComment() {
        commentService.restoreComment(100L);
        verify(commentRepository, times(1)).restoreCommentById(100L);
    }

    @Test
    void testGetCommentsByUserIdHiddenReturnsEmpty() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("user1");
        currentUser.setRoles(Set.of());
        when(authentication.isAuthenticated()).thenReturn(true);
        mockCurrentUser(currentUser);

        User targetUser = new User();
        targetUser.setId(2L);
        targetUser.setCommentsVisible(false);
        when(userRepository.findById(2L)).thenReturn(Optional.of(targetUser));

        assertTrue(commentService.getCommentsByUserId(2L, 0, 10).isEmpty());
    }
}
