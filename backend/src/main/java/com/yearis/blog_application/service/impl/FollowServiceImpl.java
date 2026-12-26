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
import com.yearis.blog_application.service.FollowService;
import com.yearis.blog_application.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class FollowServiceImpl implements FollowService {

    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final UserMapper userMapper;
    private final NotificationService notificationService;

    // to get current user
    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Override
    @Transactional
    public void toggleFollow(Long userId) {

        // first we need to make sure we have the user logged in
        User currentUser = currentUser();

        // stop user from following themselves
        if (Objects.equals(currentUser.getId(), userId)) {

            throw new UnauthorizedAccessException("You cannot follow your own account");
        }

        // check if the user to be followed exists
        User followedUser = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        Optional<Follow> followed = followRepository.findByFollowerAndFollowing(currentUser, followedUser);

        if (followed.isEmpty()) {
            // if they are not followed then we follow them

            Follow follow = new Follow();
            follow.setFollower(currentUser);
            follow.setFollowing(followedUser);

            notificationService.createNotification(
                    currentUser.getId(),    // sender
                    followedUser.getId(),   // recipient
                    currentUser.getId(),    // targetId (using follower's ID)
                    NotificationType.FOLLOW
            );

            followRepository.save(follow);
        } else {
            // if the user is already following then unfollow

            followRepository.delete(followed.get());
        }
    }

    @Override
    @Transactional
    public void toggleMute(Long userId) {

        // first we need to make sure we have the user logged in
        User currentUser = currentUser();

        // stop user from muting themselves
        if (Objects.equals(currentUser.getId(), userId)) {

            throw new UnauthorizedAccessException("You cannot mute your own account");
        }

        // check if the user to be muted exists
        User followedUser = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        Optional<Follow> followInfo = followRepository.findByFollowerAndFollowing(currentUser, followedUser);

        if (followInfo.isEmpty()) {

            throw new BadRequestException("You must follow this user before you can mute them");
        } else {

            Follow follow = followInfo.get();
            follow.setMuted(!follow.isMuted());

            followRepository.save(follow);
        }
    }

    private Optional<User> getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        String usernameOrEmail = authentication.getName();
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail);
    }

    private void populateFollowStatus(UserProfileResponse response, User viewer, User target) {
        if (viewer == null || Objects.equals(viewer.getId(), target.getId())) {
            response.setFollowing(false);
            response.setMuted(false);
            return;
        }
        followRepository.findByFollowerAndFollowing(viewer, target)
                .ifPresentOrElse(
                        follow -> {
                            response.setFollowing(true);
                            response.setMuted(follow.isMuted());
                        },
                        () -> {
                            response.setFollowing(false);
                            response.setMuted(false);
                        }
                );
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserProfileResponse> getFollowers(Long userId, int pageNo, int pageSize) {

        User viewer = getAuthenticatedUser().orElse(null);
        Pageable pageable = PageRequest.of(pageNo, pageSize);

        Page<User> followersPage = followRepository.getFollowersById(userId, pageable);

        return followersPage.stream()
                .map(user -> {
                    UserProfileResponse response = userMapper.mapToProfileResponse(user);
                    response.setFollowersCount(followRepository.countFollowersByUserId(user.getId()));
                    response.setFollowingCount(followRepository.countFollowingByUserId(user.getId()));
                    populateFollowStatus(response, viewer, user);
                    return response;
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserProfileResponse> getFollowing(Long userId, int pageNo, int pageSize) {

        User viewer = getAuthenticatedUser().orElse(null);
        Pageable pageable = PageRequest.of(pageNo, pageSize);

        Page<User> followingPage = followRepository.getFollowingById(userId, pageable);

        return followingPage.stream()
                .map(user -> {
                    UserProfileResponse response = userMapper.mapToProfileResponse(user);
                    response.setFollowersCount(followRepository.countFollowersByUserId(user.getId()));
                    response.setFollowingCount(followRepository.countFollowingByUserId(user.getId()));
                    populateFollowStatus(response, viewer, user);
                    return response;
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long countFollowersById(Long userId) {
        return followRepository.countFollowersByUserId(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public long countFollowingById(Long userId) {
        return followRepository.countFollowingByUserId(userId);
    }
}
