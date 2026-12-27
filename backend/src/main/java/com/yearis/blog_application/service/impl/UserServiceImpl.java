package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Role;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.exception.*;
import com.yearis.blog_application.mappers.UserMapper;
import com.yearis.blog_application.payload.request.PasswordChangeRequest;
import com.yearis.blog_application.payload.request.RoleUpdateRequest;
import com.yearis.blog_application.payload.request.UserUpdateRequest;
import com.yearis.blog_application.payload.request.VerificationRequest;
import com.yearis.blog_application.payload.response.CurrentUserResponse;
import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.payload.response.UserUpdateResponse;
import com.yearis.blog_application.repository.FollowRepository;
import com.yearis.blog_application.repository.ModerationLogRepository;
import com.yearis.blog_application.repository.RoleRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.CloudinaryService;
import com.yearis.blog_application.service.OtpService;
import com.yearis.blog_application.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final OtpService otpService;
    private final RoleRepository roleRepository;
    private final FollowRepository followRepository;
    private final ModerationLogRepository moderationLogRepository;
    private final CloudinaryService cloudinaryService;

    // get our current user
    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    /// R: Read
    
    // Get current user
    @Override
    @Transactional
    public CurrentUserResponse getCurrentUser() {

        User currentUser = currentUser();

        CurrentUserResponse response = userMapper.mapToCurrentUserResponse(currentUser);

        // fetch users followers
        response.setFollowersCount(followRepository.countFollowersByUserId(currentUser.getId()));

        // fetch users following
        response.setFollowingCount(followRepository.countFollowingByUserId(currentUser.getId()));

        // include latest ban reason & description if banned
        if (currentUser.isBanned()) {
            moderationLogRepository
                    .findTopByTargetUserIdAndActionTypeOrderByCreatedDateDesc(
                            currentUser.getId(), ModerationActionType.BAN_USER)
                    .ifPresent(log -> {
                        response.setBanReason(log.getCriteria());
                        response.setBanDescription(log.getDescription());
                    });
        }

        return response;
    }

    /// U: Update

    // update user profile
    @Override
    @Transactional
    public UserUpdateResponse updateUserProfile(UserUpdateRequest userUpdateRequest) {

        // first we make sure the user whose details have to be updated exists or not
        // and current user always exists
        User currentUser = currentUser();

        // update username
        if (userUpdateRequest.getUsername() != null) {

            // in case user tries to submit blank username field
            if (userUpdateRequest.getUsername().trim().isEmpty()) {

                throw new BadRequestException("Username cannot be empty");
            }

            String newUsername = userUpdateRequest.getUsername();
            if (newUsername.equalsIgnoreCase("deleted_user") ||
                    newUsername.equalsIgnoreCase("[deleted]") ||
                    newUsername.equalsIgnoreCase("[deleted_user]") ||
                    newUsername.equalsIgnoreCase("[banned_user]")) {
                throw new BadRequestException("Username contains a restricted term.");
            }

            // new username shouldn't be his current username
            if (currentUser.getUsername().equals(userUpdateRequest.getUsername())) {

                throw new BadRequestException("New username cannot be same as your current username");
            }

            // now we check if the user's new name already exists or not
            if (userRepository.existsByUsername(userUpdateRequest.getUsername())) {

                throw new BadRequestException("Username already exists.\nTry another name");
            }

            // now we set the name
            currentUser.setUsername(userUpdateRequest.getUsername());
        }

        // update about
        if (userUpdateRequest.getAbout() != null) {

            // now we set the about
            currentUser.setAbout(userUpdateRequest.getAbout());
        }

        User newUser = userRepository.save(currentUser);

        return userMapper.mapToUpdateResponse(newUser);
    }

    @Override
    @Transactional
    public void requestEmailChange(com.yearis.blog_application.payload.request.EmailUpdateRequest emailUpdateRequest) {
        User currentUser = currentUser();
        String newEmail = emailUpdateRequest.getNewEmail();

        if (currentUser.getEmail().equals(newEmail)) {
            throw new BadRequestException("New email cannot be same as your current email");
        }

        if (userRepository.existsByEmail(newEmail)) {
            throw new BadRequestException("Email already in use. Try another email");
        }

        otpService.sendOtp(newEmail);
    }

    @Override
    @Transactional
    public String verifyEmail(VerificationRequest request) {

        boolean verified = otpService.verifyOtp(request);

        if (!verified) {
            throw new InvalidOtpException("Invalid or expired OTP");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email already in use. Try another email");
        }

        User currentUser = currentUser();

        currentUser.setEmail(request.getEmail());
        currentUser.setEmailVerified(true);

        userRepository.save(currentUser);

        return "Email successfully changed";
    }

    @Override
    @Transactional
    public String updatePassword(PasswordChangeRequest passwordChangeRequest) {

        // first we wanna make sure that user is logged in for this else password cant be changed
        User currentUser = currentUser();

        // now we check if newPassword and confirmedNewPassword match or not
        if (!passwordChangeRequest.getNewPassword().equals(passwordChangeRequest.getConfirmationNewPassword())) {

            throw new ResourceConflictException("New password and Confirmed new password fields should match");
        }

        // now we check if our old password is correct and our new password doesn't match our old password
        if (!passwordEncoder.matches(passwordChangeRequest.getCurrentPassword(), currentUser.getPassword())) {

            throw new UnauthorizedAccessException("Current password is incorrect");
        }

        if (passwordEncoder.matches(passwordChangeRequest.getNewPassword(), currentUser.getPassword())) {

            throw new UnauthorizedAccessException("New password cannot be same as old password");
        }

        // now we set the password
        currentUser.setPassword(passwordEncoder.encode(passwordChangeRequest.getConfirmationNewPassword()));
        currentUser.setPasswordVersion(currentUser.getPasswordVersion() + 1); // Invalidate active JWT sessions

        // now we save it
        userRepository.save(currentUser);

        return "Password updated!";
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
    public List<UserProfileResponse> searchUsers(String username) {

        // this feature doesn't require a user to be logged in
        User viewer = getAuthenticatedUser().orElse(null);
        List<User> users = userRepository.findByUsernameContaining(username);

        return users.stream()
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
    public UserProfileResponse getPublicProfile(Long id) {

        User viewer = getAuthenticatedUser().orElse(null);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        UserProfileResponse response = userMapper.mapToProfileResponse(user);
        response.setFollowersCount(followRepository.countFollowersByUserId(id));
        response.setFollowingCount(followRepository.countFollowingByUserId(id));
        populateFollowStatus(response, viewer, user);
        return response;
    }

    @Override
    @Transactional
    public void deleteCurrentUserAccount() {
        User currentUser = currentUser();
        currentUser.setDeleted(true);
        currentUser.setPasswordVersion(currentUser.getPasswordVersion() + 1);
        userRepository.save(currentUser);
    }

    @Override
    @Transactional
    public void banUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        user.setBanned(true);
        user.setPasswordVersion(user.getPasswordVersion() + 1);
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void unbanUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        user.setBanned(false);
        user.setPasswordVersion(user.getPasswordVersion() + 1);
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void restoreUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        user.setDeleted(false);
        userRepository.save(user);
    }

    @Override
    @Transactional
    public String updateUserRole(RoleUpdateRequest request) {

        User currentUser = currentUser();

        User targetUser = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getUserId()));

        boolean promoterIsSuperAdmin = currentUser.getRoles().stream()
                .anyMatch(r -> "ROLE_SUPER_ADMIN".equalsIgnoreCase(r.getName()));

        boolean promoterIsAdmin = currentUser.getRoles().stream()
                .anyMatch(r -> "ROLE_ADMIN".equalsIgnoreCase(r.getName()));

        boolean targetIsSuperAdmin = targetUser.getRoles().stream()
                .anyMatch(r -> "ROLE_SUPER_ADMIN".equalsIgnoreCase(r.getName()));

        boolean targetIsAdmin = targetUser.getRoles().stream()
                .anyMatch(r -> "ROLE_ADMIN".equalsIgnoreCase(r.getName()));

        if (!promoterIsSuperAdmin && !promoterIsAdmin) {

            throw new UnauthorizedAccessException("You do not have permission to manage roles.");
        }

        // A SUPER_ADMIN can assign any valid role
        if (promoterIsSuperAdmin) {
            if (!"ROLE_SUPER_ADMIN".equalsIgnoreCase(request.getRoleName()) &&
                !"ROLE_ADMIN".equalsIgnoreCase(request.getRoleName()) &&
                !"ROLE_USER".equalsIgnoreCase(request.getRoleName())) {

                throw new BadRequestException("Invalid role name: " + request.getRoleName());
            }
        } else {
            // promoterIsAdmin is true
            // Admin can only modify target if target is currently ROLE_USER (not Admin, not Super Admin)
            if (targetIsSuperAdmin || targetIsAdmin) {

                throw new UnauthorizedAccessException("You can only modify users of a lower rank than yours.");
            }

            // Admin can only assign ROLE_ADMIN or ROLE_USER
            if (!"ROLE_ADMIN".equalsIgnoreCase(request.getRoleName()) &&
                !"ROLE_USER".equalsIgnoreCase(request.getRoleName())) {

                throw new UnauthorizedAccessException("You cannot assign a role higher than yours.");
            }
        }

        Role targetRole = roleRepository.findByName(request.getRoleName())
                .orElseThrow(() -> new ResourceNotFoundException("Role", "name", request.getRoleName()));

        Set<Role> roles = new java.util.HashSet<>();
        roles.add(targetRole);
        targetUser.setRoles(roles);
        targetUser.setPasswordVersion(targetUser.getPasswordVersion() + 1); // Invalidate sessions
        userRepository.save(targetUser);

        return "Role updated successfully. Active sessions invalidated.";
    }

    @Override
    @Transactional
    public void togglePostsVisibility() {

        User currentUser = currentUser();

        currentUser.setPostsVisible(!currentUser.isPostsVisible());

        userRepository.save(currentUser);
    }

    @Override
    @Transactional
    public void toggleCommentsVisibility() {

        User currentUser = currentUser();

        currentUser.setCommentsVisible(!currentUser.isCommentsVisible());

        userRepository.save(currentUser);
    }

    @Override
    @Transactional
    public CurrentUserResponse uploadAvatar(MultipartFile file) {
        
        User currentUser = currentUser();

        Map<String, String> uploaded = cloudinaryService.uploadAvatar(file, currentUser.getId());

        currentUser.setAvatarUrl(uploaded.get("url"));

        currentUser.setAvatarPublicId(uploaded.get("publicId"));

        userRepository.save(currentUser);

        return getCurrentUser();
    }

    @Override
    @Transactional
    public void deleteAvatar() {
        
        User user = currentUser();

        cloudinaryService.deleteImage(user.getAvatarPublicId());

        user.setAvatarUrl(null);

        user.setAvatarPublicId(null);
        
        userRepository.save(user);
    }
}
