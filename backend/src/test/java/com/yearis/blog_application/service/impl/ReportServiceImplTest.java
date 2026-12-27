package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.Report;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.ReportCriteria;
import com.yearis.blog_application.payload.request.CreateReportRequest;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.ReportRepository;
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

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReportServiceImplTest {

    @Mock
    private ReportRepository reportRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private CommentRepository commentRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private ReportServiceImpl reportService;

    @BeforeEach
    void setUp() {
        reportService = new ReportServiceImpl(reportRepository, userRepository, postRepository, commentRepository, notificationService);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testReportUserSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        User reportedUser = new User();
        reportedUser.setId(2L);

        User admin = new User();
        admin.setId(3L);

        when(userRepository.findById(2L)).thenReturn(Optional.of(reportedUser));
        when(userRepository.findByRoleName("ROLE_ADMIN")).thenReturn(java.util.List.of(admin));
        when(reportRepository.save(any(Report.class))).thenAnswer(invocation -> {
            Report r = invocation.getArgument(0);
            r.setId(100L);
            return r;
        });

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.SPAM);

        String result = reportService.reportUser(2L, request);

        assertEquals("User reported successfully. Administrators have been notified.", result);
        verify(reportRepository, times(1)).save(any(Report.class));
        verify(notificationService, times(1)).createNotification(eq(1L), eq(3L), eq(100L), eq(com.yearis.blog_application.enums.NotificationType.REPORT));
    }

    @Test
    void testReportUser_UserNotFound() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        when(userRepository.findById(2L)).thenReturn(Optional.empty());

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.SPAM);

        assertThrows(com.yearis.blog_application.exception.ResourceNotFoundException.class, () -> {
            reportService.reportUser(2L, request);
        });
    }

    @Test
    void testReportUser_SelfReportThrowsBadRequest() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.SPAM);

        assertThrows(com.yearis.blog_application.exception.BadRequestException.class, () -> {
            reportService.reportUser(1L, request);
        });
    }

    @Test
    void testResolveReportSuccess() {
        Report report = new Report();
        report.setId(50L);
        report.setResolved(false);

        when(reportRepository.findById(50L)).thenReturn(Optional.of(report));

        String result = reportService.resolveReport(50L);

        assertEquals("Report resolved", result);
        assertTrue(report.isResolved());
        verify(reportRepository, times(1)).save(report);
    }

    @Test
    void testResolveAllReportsForUser() {
        String result = reportService.resolveAllReportsForUser(2L);

        assertEquals("Reports resolved", result);
        verify(reportRepository, times(1)).resolveAllByReportedUserId(2L);
    }

    @Test
    void testReportPostSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        Post reportedPost = new Post();
        reportedPost.setId(10L);

        User admin = new User();
        admin.setId(3L);

        when(postRepository.findById(10L)).thenReturn(Optional.of(reportedPost));
        when(userRepository.findByRoleName("ROLE_ADMIN")).thenReturn(java.util.List.of(admin));
        when(reportRepository.save(any(Report.class))).thenAnswer(invocation -> {
            Report r = invocation.getArgument(0);
            r.setId(100L);
            return r;
        });

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.HARASSMENT);

        String result = reportService.reportPost(10L, request);

        assertEquals("Post reported successfully. Administrators have been notified.", result);
        verify(reportRepository, times(1)).save(any(Report.class));
        verify(notificationService, times(1)).createNotification(eq(1L), eq(3L), eq(100L), eq(com.yearis.blog_application.enums.NotificationType.REPORT));
    }

    @Test
    void testReportPost_PostNotFound() {
        User currentUser = new User();
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.empty());

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.HARASSMENT);

        assertThrows(com.yearis.blog_application.exception.ResourceNotFoundException.class, () -> {
            reportService.reportPost(10L, request);
        });
    }

    @Test
    void testReportCommentSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment reportedComment = new Comment();
        reportedComment.setId(20L);
        reportedComment.setPost(post);

        User admin = new User();
        admin.setId(3L);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.of(reportedComment));
        when(userRepository.findByRoleName("ROLE_ADMIN")).thenReturn(java.util.List.of(admin));
        when(reportRepository.save(any(Report.class))).thenAnswer(invocation -> {
            Report r = invocation.getArgument(0);
            r.setId(100L);
            return r;
        });

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.HATE_SPEECH);

        String result = reportService.reportComment(10L, 20L, request);

        assertEquals("Comment reported successfully. Administrators have been notified.", result);
        verify(reportRepository, times(1)).save(any(Report.class));
        verify(notificationService, times(1)).createNotification(eq(1L), eq(3L), eq(100L), eq(com.yearis.blog_application.enums.NotificationType.REPORT));
    }

    @Test
    void testReportComment_PostNotFound() {
        User currentUser = new User();
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        when(postRepository.findById(10L)).thenReturn(Optional.empty());

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.HATE_SPEECH);

        assertThrows(com.yearis.blog_application.exception.ResourceNotFoundException.class, () -> {
            reportService.reportComment(10L, 20L, request);
        });
    }

    @Test
    void testReportComment_CommentNotFound() {
        User currentUser = new User();
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.empty());

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.HATE_SPEECH);

        assertThrows(com.yearis.blog_application.exception.ResourceNotFoundException.class, () -> {
            reportService.reportComment(10L, 20L, request);
        });
    }

    @Test
    void testReportComment_CommentNotBelongToPost() {
        User currentUser = new User();
        currentUser.setUsername("reporter");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Post otherPost = new Post();
        otherPost.setId(11L);

        Comment reportedComment = new Comment();
        reportedComment.setId(20L);
        reportedComment.setPost(otherPost);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(commentRepository.findById(20L)).thenReturn(Optional.of(reportedComment));

        CreateReportRequest request = new CreateReportRequest();
        request.setCriteria(ReportCriteria.HATE_SPEECH);

        assertThrows(com.yearis.blog_application.exception.BadRequestException.class, () -> {
            reportService.reportComment(10L, 20L, request);
        });
    }
}
