package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.Role;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.event.PostCreatedEvent;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.payload.request.PostRequest;
import com.yearis.blog_application.payload.request.PostUpdateRequest;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.repository.FollowRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.HistoryService;
import com.yearis.blog_application.service.NotificationService;
import com.yearis.blog_application.service.RecommendationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collections;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PostServiceImplTest {

    @Mock
    private PostRepository postRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private LikeRepository likeRepository;
    @Mock
    private PostMapper postMapper;
    @Mock
    private ApplicationEventPublisher eventPublisher;
    @Mock
    private NotificationService notificationService;
    @Mock
    private RecommendationService recommendationService;
    @Mock
    private SaveRepository saveRepository;
    @Mock
    private HistoryService historyService;
    @Mock
    private FollowRepository followRepository;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private PostServiceImpl postService;

    @BeforeEach
    void setUp() {
        postService = new PostServiceImpl(postRepository, userRepository, likeRepository, postMapper, eventPublisher, notificationService, recommendationService, saveRepository, historyService, followRepository);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        if (user.getRoles() == null) {
            user.setRoles(Collections.emptySet());
        }
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testCreatePostSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("author");
        mockCurrentUser(currentUser);

        PostRequest request = new PostRequest();
        request.setTitle("New Post");
        request.setContent("Content");

        Post post = new Post();
        post.setId(10L);
        post.setTitle("New Post");
        post.setContent("Content");

        when(postMapper.mapToEntity(request)).thenReturn(post);
        when(postRepository.save(post)).thenReturn(post);
        when(postMapper.mapToResponse(post)).thenReturn(new PostResponse());

        postService.createPost(request);

        verify(postRepository, times(1)).save(post);
        verify(likeRepository, times(1)).save(any(Like.class));
        verify(eventPublisher, times(1)).publishEvent(any(PostCreatedEvent.class));
    }

    @Test
    void testFindPostByIdSuccess() {
        Post post = new Post();
        post.setId(10L);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        postService.findPostById(10L);

        verify(historyService, times(1)).createHistory(10L);
        verify(postMapper, times(1)).mapToResponse(post);
    }

    @Test
    void testUpdatePostSuccess() {
        User currentUser = new User();
        currentUser.setUsername("author");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setAuthor(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(postRepository.save(post)).thenReturn(post);
        when(postMapper.mapToResponse(post)).thenReturn(new PostResponse());

        PostUpdateRequest request = new PostUpdateRequest();
        request.setContent("New Content");

        postService.updatePost(request, 10L);

        assertEquals("New Content", post.getContent());
        assertTrue(post.isEdited());
        verify(recommendationService, times(1)).savePostVector(eq(10L), anyString());
    }

    @Test
    void testUpdatePostUnauthorizedThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("current");
        mockCurrentUser(currentUser);

        User author = new User();
        author.setUsername("author");

        Post post = new Post();
        post.setId(10L);
        post.setAuthor(author);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        PostUpdateRequest request = new PostUpdateRequest();

        assertThrows(UnauthorizedAccessException.class, () -> postService.updatePost(request, 10L));
    }

    @Test
    void testUpdatePostEmptyContentThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("author");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setAuthor(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        PostUpdateRequest request = new PostUpdateRequest();
        request.setContent(" ");

        assertThrows(BadRequestException.class, () -> postService.updatePost(request, 10L));
    }

    @Test
    void testDeletePostByAuthorSuccess() {
        User currentUser = new User();
        currentUser.setUsername("author");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setAuthor(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        postService.deletePost(10L);

        assertEquals("[deleted by user]", post.getContent());
        assertNull(post.getAuthor());
        assertTrue(post.isDeleted());
        verify(postRepository, times(1)).save(post);
        verify(recommendationService, times(1)).deletePostVector(10L);
    }

    @Test
    void testDeletePostByAdminSuccess() {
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
        post.setAuthor(author);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        postService.deletePost(10L);

        assertTrue(post.isDeleted());
        verify(notificationService, times(1)).createNotification(1L, 2L, 10L, NotificationType.DELETED);
        verify(recommendationService, times(1)).deletePostVector(10L);
    }

    @Test
    void testRestorePostSuccess() {
        Post post = new Post();
        post.setId(10L);
        post.setTitle("Title");
        post.setContent("Content");

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        postService.restorePost(10L);

        verify(postRepository, times(1)).restorePostById(10L);
        verify(recommendationService, times(1)).savePostVector(eq(10L), anyString());
    }

    @Test
    void testFindLikedPostsByUserIdUnauthorizedThrowsException() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("user1");
        mockCurrentUser(currentUser);

        assertThrows(UnauthorizedAccessException.class, () -> postService.findLikedPostsByUserId(2L, 0, 10));
    }

    @Test
    void testFindSavedPostsByUserIdUnauthorizedThrowsException() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("user1");
        mockCurrentUser(currentUser);

        assertThrows(UnauthorizedAccessException.class, () -> postService.findSavedPostsByUserId(2L, 0, 10));
    }
}
