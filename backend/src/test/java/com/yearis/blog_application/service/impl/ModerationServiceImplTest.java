package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.ModerationLog;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.enums.ReportCriteria;
import com.yearis.blog_application.mappers.CommentMapper;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.mappers.UserMapper;
import com.yearis.blog_application.payload.request.ModerationActionRequest;
import com.yearis.blog_application.payload.response.AdminStatsResponse;
import com.yearis.blog_application.payload.response.CommentResponse;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ModerationServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private CommentRepository commentRepository;
    @Mock
    private ReportRepository reportRepository;
    @Mock
    private FollowRepository followRepository;
    @Mock
    private ModerationLogRepository moderationLogRepository;
    @Mock
    private PostMapper postMapper;
    @Mock
    private CommentMapper commentMapper;
    @Mock
    private UserMapper userMapper;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private ModerationServiceImpl moderationService;

    @BeforeEach
    void setUp() {
        moderationService = new ModerationServiceImpl(
                userRepository, postRepository, commentRepository, reportRepository,
                followRepository, moderationLogRepository, postMapper, commentMapper, userMapper
        );
        SecurityContextHolder.setContext(securityContext);
    }

    @Test
    void testGetAdminStats() {
        when(userRepository.count()).thenReturn(20L);
        when(postRepository.countByIsDeletedFalse()).thenReturn(15L);
        when(userRepository.countByIsBannedTrue()).thenReturn(2L);
        when(reportRepository.countByResolvedFalse()).thenReturn(5L);

        AdminStatsResponse stats = moderationService.getAdminStats();

        assertEquals(20L, stats.totalUsers());
        assertEquals(15L, stats.totalPosts());
        assertEquals(2L, stats.bannedUsers());
        assertEquals(5L, stats.pendingReports());
    }

    @Test
    void testGetDeletedPostsRestoresOriginalContentForAdmin() {
        Post post = new Post();
        post.setId(10L);
        post.setContent("Original removed post text");
        post.setDeleted(true);

        PostResponse maskedResponse = new PostResponse();
        maskedResponse.setId(10L);
        maskedResponse.setContent("Sorry, this post was deleted by admin.");

        when(postRepository.findAdminDeletedPosts(any(Pageable.class))).thenReturn(new PageImpl<>(List.of(post)));
        when(postMapper.mapToResponse(post)).thenReturn(maskedResponse);

        List<PostResponse> result = moderationService.getDeletedPosts(0, 10);

        assertEquals(1, result.size());
        assertEquals("Original removed post text", result.get(0).getContent());
    }

    @Test
    void testGetDeletedCommentsRestoresOriginalBodyForAdmin() {
        Comment comment = new Comment();
        comment.setId(20L);
        comment.setBody("Original removed comment");
        comment.setDeleted(true);

        CommentResponse maskedResponse = new CommentResponse();
        maskedResponse.setId(20L);
        maskedResponse.setBody("Sorry, this comment was deleted by admin.");

        when(commentRepository.findAdminDeletedComments(any(Pageable.class))).thenReturn(new PageImpl<>(List.of(comment)));
        when(commentMapper.mapToResponse(comment)).thenReturn(maskedResponse);

        List<CommentResponse> result = moderationService.getDeletedComments(0, 10);

        assertEquals(1, result.size());
        assertEquals("Original removed comment", result.get(0).getBody());
    }

    @Test
    void testGetBannedUsers() {
        User user = new User();
        user.setId(5L);
        user.setBanned(true);

        UserProfileResponse profile = new UserProfileResponse();
        profile.setId(5L);

        when(userRepository.findByIsBannedTrue()).thenReturn(List.of(user));
        when(userMapper.mapToProfileResponse(user)).thenReturn(profile);
        when(followRepository.countFollowersByUserId(5L)).thenReturn(3L);
        when(followRepository.countFollowingByUserId(5L)).thenReturn(1L);

        List<UserProfileResponse> result = moderationService.getBannedUsers();

        assertEquals(1, result.size());
        assertEquals(3L, result.get(0).getFollowersCount());
        assertEquals(1L, result.get(0).getFollowingCount());
    }

    @Test
    void testLogActionSkipsWhenRequestIsNull() {
        moderationService.logAction(ModerationActionType.BAN_USER, null, 2L, null, null);
        verify(moderationLogRepository, never()).save(any(ModerationLog.class));
    }

    @Test
    void testLogActionSavesWhenRequestProvided() {
        User admin = new User();
        admin.setId(1L);
        admin.setUsername("admin");

        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn("admin");
        when(userRepository.findByUsernameOrEmail("admin", "admin")).thenReturn(Optional.of(admin));

        ModerationActionRequest request = new ModerationActionRequest();
        request.setCriteria(ReportCriteria.SPAM);
        request.setDescription("Repeated spam links");

        moderationService.logAction(ModerationActionType.BAN_USER, request, 2L, null, null);

        verify(moderationLogRepository, times(1)).save(any(ModerationLog.class));
    }
}
