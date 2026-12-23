package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Follow;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.UserMapper;
import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.repository.FollowRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FollowServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private FollowRepository followRepository;
    @Mock
    private UserMapper userMapper;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private FollowServiceImpl followService;

    @BeforeEach
    void setUp() {
        followService = new FollowServiceImpl(userRepository, followRepository, userMapper, notificationService);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testToggleFollowNewSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("follower");
        mockCurrentUser(currentUser);

        User targetUser = new User();
        targetUser.setId(2L);
        targetUser.setUsername("target");

        when(userRepository.findById(2L)).thenReturn(Optional.of(targetUser));
        when(followRepository.findByFollowerAndFollowing(currentUser, targetUser)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> followService.toggleFollow(2L));

        verify(followRepository, times(1)).save(any(Follow.class));
        verify(notificationService, times(1)).createNotification(1L, 2L, 1L, NotificationType.FOLLOW);
    }

    @Test
    void testToggleFollowExistingUnfollowSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("follower");
        mockCurrentUser(currentUser);

        User targetUser = new User();
        targetUser.setId(2L);
        targetUser.setUsername("target");

        Follow follow = new Follow();
        follow.setFollower(currentUser);
        follow.setFollowing(targetUser);

        when(userRepository.findById(2L)).thenReturn(Optional.of(targetUser));
        when(followRepository.findByFollowerAndFollowing(currentUser, targetUser)).thenReturn(Optional.of(follow));

        assertDoesNotThrow(() -> followService.toggleFollow(2L));

        verify(followRepository, times(1)).delete(follow);
        verify(followRepository, never()).save(any(Follow.class));
    }

    @Test
    void testToggleFollowSelfThrowsException() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("follower");
        mockCurrentUser(currentUser);

        assertThrows(UnauthorizedAccessException.class, () -> followService.toggleFollow(1L));
    }

    @Test
    void testToggleMuteSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("follower");
        mockCurrentUser(currentUser);

        User targetUser = new User();
        targetUser.setId(2L);
        targetUser.setUsername("target");

        Follow follow = new Follow();
        follow.setFollower(currentUser);
        follow.setFollowing(targetUser);
        follow.setMuted(false);

        when(userRepository.findById(2L)).thenReturn(Optional.of(targetUser));
        when(followRepository.findByFollowerAndFollowing(currentUser, targetUser)).thenReturn(Optional.of(follow));

        assertDoesNotThrow(() -> followService.toggleMute(2L));

        assertTrue(follow.isMuted());
        verify(followRepository, times(1)).save(follow);
    }

    @Test
    void testToggleMuteSelfThrowsException() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("follower");
        mockCurrentUser(currentUser);

        assertThrows(UnauthorizedAccessException.class, () -> followService.toggleMute(1L));
    }

    @Test
    void testToggleMuteNotFollowedThrowsException() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("follower");
        mockCurrentUser(currentUser);

        User targetUser = new User();
        targetUser.setId(2L);
        targetUser.setUsername("target");

        when(userRepository.findById(2L)).thenReturn(Optional.of(targetUser));
        when(followRepository.findByFollowerAndFollowing(currentUser, targetUser)).thenReturn(Optional.empty());

        assertThrows(BadRequestException.class, () -> followService.toggleMute(2L));
    }

    @Test
    void testGetFollowers() {
        User user = new User();
        user.setId(10L);
        List<User> followers = List.of(user);
        Page<User> followersPage = new PageImpl<>(followers);

        when(followRepository.getFollowersById(eq(10L), any(Pageable.class))).thenReturn(followersPage);
        when(userMapper.mapToProfileResponse(user)).thenReturn(new UserProfileResponse());
        when(followRepository.countFollowersByUserId(10L)).thenReturn(5L);
        when(followRepository.countFollowingByUserId(10L)).thenReturn(10L);

        List<UserProfileResponse> result = followService.getFollowers(10L, 0, 10);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(5L, result.get(0).getFollowersCount());
        assertEquals(10L, result.get(0).getFollowingCount());
    }

    @Test
    void testCountFollowersById() {
        when(followRepository.countFollowersByUserId(10L)).thenReturn(100L);
        assertEquals(100L, followService.countFollowersById(10L));
    }

    @Test
    void testCountFollowingById() {
        when(followRepository.countFollowingByUserId(10L)).thenReturn(50L);
        assertEquals(50L, followService.countFollowingById(10L));
    }
}
