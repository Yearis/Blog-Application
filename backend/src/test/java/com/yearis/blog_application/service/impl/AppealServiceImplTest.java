package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Appeal;
import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.AppealStatus;
import com.yearis.blog_application.enums.AppealTargetType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.payload.request.AppealRequest;
import com.yearis.blog_application.payload.request.AppealReviewRequest;
import com.yearis.blog_application.payload.request.ContentAppealRequest;
import com.yearis.blog_application.payload.response.AppealResponse;
import com.yearis.blog_application.repository.AppealRepository;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.CommentService;
import com.yearis.blog_application.service.PostService;
import com.yearis.blog_application.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppealServiceImplTest {

    @Mock
    private AppealRepository appealRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private CommentRepository commentRepository;
    @Mock
    private UserService userService;
    @Mock
    private PostService postService;
    @Mock
    private CommentService commentService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private AppealServiceImpl appealService;

    @BeforeEach
    void setUp() {
        appealService = new AppealServiceImpl(
                appealRepository, userRepository, postRepository, commentRepository,
                userService, postService, commentService
        );
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testCreateAppealSuccess() {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");
        mockCurrentUser(user);

        AppealRequest request = new AppealRequest();
        request.setTargetType(AppealTargetType.USER_BAN);
        request.setTargetId(1L);
        request.setReason("It was a mistake");

        when(appealRepository.save(any(Appeal.class))).thenAnswer(inv -> {
            Appeal a = inv.getArgument(0);
            a.setId(10L);
            return a;
        });

        AppealResponse response = appealService.createAppeal(request);

        assertEquals(10L, response.getId());
        assertEquals(AppealTargetType.USER_BAN, response.getTargetType());
        assertEquals(AppealStatus.PENDING, response.getStatus());
        assertEquals("It was a mistake", response.getReason());
    }

    @Test
    void testAppealPostSuccess() {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");
        mockCurrentUser(user);

        Post post = new Post();
        post.setId(20L);
        when(postRepository.findById(20L)).thenReturn(Optional.of(post));
        when(appealRepository.save(any(Appeal.class))).thenAnswer(inv -> inv.getArgument(0));

        ContentAppealRequest request = new ContentAppealRequest();
        request.setReason("Please restore my post");

        AppealResponse response = appealService.appealPost(20L, request);

        assertEquals(AppealTargetType.POST, response.getTargetType());
        assertEquals(20L, response.getTargetId());
        assertEquals(AppealStatus.PENDING, response.getStatus());
    }

    @Test
    void testAppealPostNotFoundThrows() {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");
        mockCurrentUser(user);

        when(postRepository.findById(99L)).thenReturn(Optional.empty());

        ContentAppealRequest request = new ContentAppealRequest();
        request.setReason("Please restore");

        assertThrows(ResourceNotFoundException.class, () -> appealService.appealPost(99L, request));
    }

    @Test
    void testAppealCommentSuccess() {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");
        mockCurrentUser(user);

        Comment comment = new Comment();
        comment.setId(30L);
        when(commentRepository.findById(30L)).thenReturn(Optional.of(comment));
        when(appealRepository.save(any(Appeal.class))).thenAnswer(inv -> inv.getArgument(0));

        ContentAppealRequest request = new ContentAppealRequest();
        request.setReason("Please restore my comment");

        AppealResponse response = appealService.appealComment(30L, request);

        assertEquals(AppealTargetType.COMMENT, response.getTargetType());
        assertEquals(30L, response.getTargetId());
    }

    @Test
    void testReviewAppealApprovedUnbansUser() {
        User owner = new User();
        owner.setId(2L);
        owner.setUsername("bannedUser");

        User admin = new User();
        admin.setId(1L);
        admin.setUsername("admin");
        mockCurrentUser(admin);

        Appeal appeal = Appeal.builder()
                .id(5L)
                .user(owner)
                .targetType(AppealTargetType.USER_BAN)
                .targetId(2L)
                .reason("Sorry")
                .status(AppealStatus.PENDING)
                .build();

        when(appealRepository.findById(5L)).thenReturn(Optional.of(appeal));
        when(appealRepository.save(any(Appeal.class))).thenAnswer(inv -> inv.getArgument(0));

        AppealReviewRequest request = new AppealReviewRequest();
        request.setStatus(AppealStatus.APPROVED);
        request.setAdminResponse("Unbanned");

        AppealResponse response = appealService.reviewAppeal(5L, request);

        assertEquals(AppealStatus.APPROVED, response.getStatus());
        assertEquals("Unbanned", response.getAdminResponse());
        assertNotNull(response.getReviewedDate());
        verify(userService, times(1)).unbanUser(2L);
    }

    @Test
    void testReviewAppealApprovedRestoresPost() {
        User owner = new User();
        owner.setId(2L);
        owner.setUsername("alice");

        User admin = new User();
        admin.setId(1L);
        admin.setUsername("admin");
        mockCurrentUser(admin);

        Appeal appeal = Appeal.builder()
                .id(6L)
                .user(owner)
                .targetType(AppealTargetType.POST)
                .targetId(20L)
                .reason("False positive")
                .status(AppealStatus.PENDING)
                .build();

        when(appealRepository.findById(6L)).thenReturn(Optional.of(appeal));
        when(appealRepository.save(any(Appeal.class))).thenAnswer(inv -> inv.getArgument(0));

        AppealReviewRequest request = new AppealReviewRequest();
        request.setStatus(AppealStatus.APPROVED);

        appealService.reviewAppeal(6L, request);

        verify(postService, times(1)).restorePost(20L);
    }

    @Test
    void testReviewAppealRejectedDoesNotRestore() {
        User owner = new User();
        owner.setId(2L);
        owner.setUsername("alice");

        User admin = new User();
        admin.setId(1L);
        admin.setUsername("admin");
        mockCurrentUser(admin);

        Appeal appeal = Appeal.builder()
                .id(7L)
                .user(owner)
                .targetType(AppealTargetType.COMMENT)
                .targetId(30L)
                .reason("Please")
                .status(AppealStatus.PENDING)
                .build();

        when(appealRepository.findById(7L)).thenReturn(Optional.of(appeal));
        when(appealRepository.save(any(Appeal.class))).thenAnswer(inv -> inv.getArgument(0));

        AppealReviewRequest request = new AppealReviewRequest();
        request.setStatus(AppealStatus.REJECTED);
        request.setAdminResponse("Violates guidelines");

        AppealResponse response = appealService.reviewAppeal(7L, request);

        assertEquals(AppealStatus.REJECTED, response.getStatus());
        verify(commentService, never()).restoreComment(anyLong());
    }

    @Test
    void testReviewAppealPendingStatusThrowsBadRequest() {
        AppealReviewRequest request = new AppealReviewRequest();
        request.setStatus(AppealStatus.PENDING);

        assertThrows(BadRequestException.class, () -> appealService.reviewAppeal(1L, request));
    }

    @Test
    void testGetPendingResolvedAndAllAppeals() {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");

        Appeal pending = Appeal.builder().id(1L).user(user).status(AppealStatus.PENDING).build();
        Appeal approved = Appeal.builder().id(2L).user(user).status(AppealStatus.APPROVED).build();

        when(appealRepository.findByStatusOrderByCreatedDateDesc(AppealStatus.PENDING)).thenReturn(List.of(pending));
        when(appealRepository.findByStatusNotOrderByReviewedDateDesc(AppealStatus.PENDING)).thenReturn(List.of(approved));
        when(appealRepository.findAllByOrderByCreatedDateDesc()).thenReturn(List.of(pending, approved));

        assertEquals(1, appealService.getPendingAppeals().size());
        assertEquals(1, appealService.getResolvedAppeals().size());
        assertEquals(2, appealService.getAllAppeals().size());
    }
}
