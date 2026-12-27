package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Role;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.exception.*;
import com.yearis.blog_application.mappers.UserMapper;
import com.yearis.blog_application.payload.request.EmailUpdateRequest;
import com.yearis.blog_application.payload.request.PasswordChangeRequest;
import com.yearis.blog_application.payload.request.RoleUpdateRequest;
import com.yearis.blog_application.payload.request.UserUpdateRequest;
import com.yearis.blog_application.payload.request.VerificationRequest;
import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.payload.response.UserUpdateResponse;
import com.yearis.blog_application.repository.FollowRepository;
import com.yearis.blog_application.repository.ModerationLogRepository;
import com.yearis.blog_application.repository.RoleRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.CloudinaryService;
import com.yearis.blog_application.service.OtpService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private UserMapper userMapper;
    @Mock
    private OtpService otpService;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private FollowRepository followRepository;
    @Mock
    private ModerationLogRepository moderationLogRepository;
    @Mock
    private CloudinaryService cloudinaryService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userRepository, passwordEncoder, userMapper, otpService, roleRepository, followRepository, moderationLogRepository, cloudinaryService);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    // --- updateUserProfile Tests ---

    @Test
    void testUpdateUserProfile_Success() {
        User user = new User();
        user.setUsername("oldname");
        user.setAbout("old about");
        mockCurrentUser(user);

        UserUpdateRequest request = new UserUpdateRequest();
        request.setUsername("newname");
        request.setAbout("new about");

        when(userRepository.existsByUsername("newname")).thenReturn(false);
        when(userRepository.save(user)).thenReturn(user);

        UserUpdateResponse response = new UserUpdateResponse();
        when(userMapper.mapToUpdateResponse(user)).thenReturn(response);

        UserUpdateResponse result = userService.updateUserProfile(request);

        assertNotNull(result);
        assertEquals("newname", user.getUsername());
        assertEquals("new about", user.getAbout());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testUpdateUserProfile_EmptyUsername() {
        User user = new User();
        user.setUsername("oldname");
        mockCurrentUser(user);

        UserUpdateRequest request = new UserUpdateRequest();
        request.setUsername("   ");

        assertThrows(BadRequestException.class, () -> userService.updateUserProfile(request));
    }

    @Test
    void testUpdateUserProfile_RestrictedUsername() {
        User user = new User();
        user.setUsername("oldname");
        mockCurrentUser(user);

        UserUpdateRequest request = new UserUpdateRequest();
        request.setUsername("[deleted]");

        assertThrows(BadRequestException.class, () -> userService.updateUserProfile(request));
    }

    @Test
    void testUpdateUserProfile_SameUsername() {
        User user = new User();
        user.setUsername("oldname");
        mockCurrentUser(user);

        UserUpdateRequest request = new UserUpdateRequest();
        request.setUsername("oldname");

        assertThrows(BadRequestException.class, () -> userService.updateUserProfile(request));
    }

    @Test
    void testUpdateUserProfile_UsernameAlreadyExists() {
        User user = new User();
        user.setUsername("oldname");
        mockCurrentUser(user);

        UserUpdateRequest request = new UserUpdateRequest();
        request.setUsername("existingname");

        when(userRepository.existsByUsername("existingname")).thenReturn(true);

        assertThrows(BadRequestException.class, () -> userService.updateUserProfile(request));
    }

    // --- requestEmailChange Tests ---

    @Test
    void testRequestEmailChange_Success() {
        User user = new User();
        user.setUsername("testuser");
        user.setEmail("current@example.com");
        mockCurrentUser(user);

        EmailUpdateRequest request = new EmailUpdateRequest();
        request.setNewEmail("new@example.com");

        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);

        assertDoesNotThrow(() -> userService.requestEmailChange(request));
        verify(otpService, times(1)).sendOtp("new@example.com");
    }

    @Test
    void testRequestEmailChange_SameEmail() {
        User user = new User();
        user.setUsername("testuser");
        user.setEmail("current@example.com");
        mockCurrentUser(user);

        EmailUpdateRequest request = new EmailUpdateRequest();
        request.setNewEmail("current@example.com");

        assertThrows(BadRequestException.class, () -> userService.requestEmailChange(request));
    }

    @Test
    void testRequestEmailChange_EmailAlreadyExists() {
        User user = new User();
        user.setUsername("testuser");
        user.setEmail("current@example.com");
        mockCurrentUser(user);

        EmailUpdateRequest request = new EmailUpdateRequest();
        request.setNewEmail("existing@example.com");

        when(userRepository.existsByEmail("existing@example.com")).thenReturn(true);

        assertThrows(BadRequestException.class, () -> userService.requestEmailChange(request));
    }

    // --- verifyEmail Tests ---

    @Test
    void testVerifyEmailSuccess() {
        User user = new User();
        user.setUsername("testuser");
        user.setEmail("old@example.com");
        mockCurrentUser(user);

        VerificationRequest request = new VerificationRequest();
        request.setEmail("new@example.com");
        request.setOtp("123456");

        when(otpService.verifyOtp(request)).thenReturn(true);
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);

        String result = userService.verifyEmail(request);

        assertEquals("Email successfully changed", result);
        assertEquals("new@example.com", user.getEmail());
        assertTrue(user.isEmailVerified());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testVerifyEmailInvalidOtp() {
        VerificationRequest request = new VerificationRequest();
        request.setEmail("new@example.com");
        request.setOtp("000000");

        when(otpService.verifyOtp(request)).thenReturn(false);

        assertThrows(InvalidOtpException.class, () -> userService.verifyEmail(request));
    }

    @Test
    void testVerifyEmailDuplicate() {
        VerificationRequest request = new VerificationRequest();
        request.setEmail("duplicate@example.com");
        request.setOtp("123456");

        when(otpService.verifyOtp(request)).thenReturn(true);
        when(userRepository.existsByEmail("duplicate@example.com")).thenReturn(true);

        assertThrows(BadRequestException.class, () -> userService.verifyEmail(request));
    }

    // --- updatePassword Tests ---

    @Test
    void testUpdatePasswordSuccess() {
        User user = new User();
        user.setUsername("testuser");
        user.setPassword("hashed_old");
        mockCurrentUser(user);

        PasswordChangeRequest request = new PasswordChangeRequest();
        request.setCurrentPassword("old");
        request.setNewPassword("newpass");
        request.setConfirmationNewPassword("newpass");

        when(passwordEncoder.matches("old", "hashed_old")).thenReturn(true);
        when(passwordEncoder.matches("newpass", "hashed_old")).thenReturn(false);
        when(passwordEncoder.encode("newpass")).thenReturn("hashed_new");

        String result = userService.updatePassword(request);

        assertEquals("Password updated!", result);
        assertEquals("hashed_new", user.getPassword());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testUpdatePasswordMismatch() {
        User user = new User();
        user.setUsername("testuser");
        mockCurrentUser(user);

        PasswordChangeRequest request = new PasswordChangeRequest();
        request.setCurrentPassword("old");
        request.setNewPassword("newpass");
        request.setConfirmationNewPassword("mismatch");

        assertThrows(ResourceConflictException.class, () -> userService.updatePassword(request));
    }

    @Test
    void testUpdatePassword_IncorrectCurrentPassword() {
        User user = new User();
        user.setUsername("testuser");
        user.setPassword("hashed_old");
        mockCurrentUser(user);

        PasswordChangeRequest request = new PasswordChangeRequest();
        request.setCurrentPassword("wrong_old");
        request.setNewPassword("newpass");
        request.setConfirmationNewPassword("newpass");

        when(passwordEncoder.matches("wrong_old", "hashed_old")).thenReturn(false);

        assertThrows(UnauthorizedAccessException.class, () -> userService.updatePassword(request));
    }

    @Test
    void testUpdatePassword_NewPasswordSameAsOld() {
        User user = new User();
        user.setUsername("testuser");
        user.setPassword("hashed_old");
        mockCurrentUser(user);

        PasswordChangeRequest request = new PasswordChangeRequest();
        request.setCurrentPassword("old");
        request.setNewPassword("old");
        request.setConfirmationNewPassword("old");

        when(passwordEncoder.matches("old", "hashed_old")).thenReturn(true);

        assertThrows(UnauthorizedAccessException.class, () -> userService.updatePassword(request));
    }

    // --- searchUsers Tests ---

    @Test
    void testSearchUsers() {
        User user = new User();
        user.setId(10L);
        user.setUsername("someuser");

        when(userRepository.findByUsernameContaining("some")).thenReturn(List.of(user));
        UserProfileResponse profileResponse = new UserProfileResponse();
        when(userMapper.mapToProfileResponse(user)).thenReturn(profileResponse);
        when(followRepository.countFollowersByUserId(10L)).thenReturn(5L);
        when(followRepository.countFollowingByUserId(10L)).thenReturn(8L);

        List<UserProfileResponse> results = userService.searchUsers("some");

        assertEquals(1, results.size());
        assertEquals(5L, results.get(0).getFollowersCount());
        assertEquals(8L, results.get(0).getFollowingCount());
    }

    // --- getPublicProfile Tests ---

    @Test
    void testGetPublicProfile_Success() {
        User user = new User();
        user.setId(10L);
        user.setUsername("someuser");

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        UserProfileResponse profileResponse = new UserProfileResponse();
        when(userMapper.mapToProfileResponse(user)).thenReturn(profileResponse);
        when(followRepository.countFollowersByUserId(10L)).thenReturn(5L);
        when(followRepository.countFollowingByUserId(10L)).thenReturn(8L);

        UserProfileResponse result = userService.getPublicProfile(10L);

        assertNotNull(result);
        assertEquals(5L, result.getFollowersCount());
        assertEquals(8L, result.getFollowingCount());
    }

    @Test
    void testGetPublicProfile_UserNotFound() {
        when(userRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.getPublicProfile(10L));
    }

    // --- deleteCurrentUserAccount Test ---

    @Test
    void testDeleteCurrentUserAccount() {
        User user = new User();
        user.setUsername("testuser");
        user.setDeleted(false);
        user.setPasswordVersion(2);
        mockCurrentUser(user);

        userService.deleteCurrentUserAccount();

        assertTrue(user.isDeleted());
        assertEquals(3, user.getPasswordVersion());
        verify(userRepository, times(1)).save(user);
    }

    // --- ban/unban/restore User Tests ---

    @Test
    void testBanUser_Success() {
        User user = new User();
        user.setId(10L);
        user.setBanned(false);
        user.setPasswordVersion(1);

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        userService.banUser(10L);

        assertTrue(user.isBanned());
        assertEquals(2, user.getPasswordVersion());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testBanUser_UserNotFound() {
        when(userRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.banUser(10L));
    }

    @Test
    void testUnbanUser_Success() {
        User user = new User();
        user.setId(10L);
        user.setBanned(true);

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        userService.unbanUser(10L);

        assertFalse(user.isBanned());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testUnbanUser_UserNotFound() {
        when(userRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.unbanUser(10L));
    }

    @Test
    void testRestoreUser_Success() {
        User user = new User();
        user.setId(10L);
        user.setDeleted(true);

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        userService.restoreUser(10L);

        assertFalse(user.isDeleted());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testRestoreUser_UserNotFound() {
        when(userRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.restoreUser(10L));
    }

    // --- updateUserRole Tests ---

    @Test
    void testUpdateUserRole_PromoterNoPermission() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role userRole = new Role();
        userRole.setName("ROLE_USER");
        promoter.setRoles(Set.of(userRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        target.setRoles(Collections.emptySet());

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_ADMIN");

        assertThrows(UnauthorizedAccessException.class, () -> userService.updateUserRole(request));
    }

    @Test
    void testUpdateUserRole_SuperAdmin_Success() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role superAdminRole = new Role();
        superAdminRole.setName("ROLE_SUPER_ADMIN");
        promoter.setRoles(Set.of(superAdminRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        Role userRole = new Role();
        userRole.setName("ROLE_USER");
        target.setRoles(new HashSet<>(Set.of(userRole)));
        target.setPasswordVersion(1);

        Role newRole = new Role();
        newRole.setName("ROLE_ADMIN");

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));
        when(roleRepository.findByName("ROLE_ADMIN")).thenReturn(Optional.of(newRole));

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_ADMIN");

        String result = userService.updateUserRole(request);

        assertEquals("Role updated successfully. Active sessions invalidated.", result);
        assertEquals(2, target.getPasswordVersion());
        assertTrue(target.getRoles().contains(newRole));
        verify(userRepository, times(1)).save(target);
    }

    @Test
    void testUpdateUserRole_SuperAdmin_InvalidRole() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role superAdminRole = new Role();
        superAdminRole.setName("ROLE_SUPER_ADMIN");
        promoter.setRoles(Set.of(superAdminRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        target.setRoles(Collections.emptySet());

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_INVALID");

        assertThrows(BadRequestException.class, () -> userService.updateUserRole(request));
    }

    @Test
    void testUpdateUserRole_Admin_Success() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role adminRole = new Role();
        adminRole.setName("ROLE_ADMIN");
        promoter.setRoles(Set.of(adminRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        Role userRole = new Role();
        userRole.setName("ROLE_USER");
        target.setRoles(Set.of(userRole));

        Role newRole = new Role();
        newRole.setName("ROLE_ADMIN");

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));
        when(roleRepository.findByName("ROLE_ADMIN")).thenReturn(Optional.of(newRole));

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_ADMIN");

        String result = userService.updateUserRole(request);

        assertEquals("Role updated successfully. Active sessions invalidated.", result);
        verify(userRepository, times(1)).save(target);
    }

    @Test
    void testUpdateUserRole_Admin_TargetNotLowerRank() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role adminRole = new Role();
        adminRole.setName("ROLE_ADMIN");
        promoter.setRoles(Set.of(adminRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        Role targetRole = new Role();
        targetRole.setName("ROLE_ADMIN"); // Target is also Admin!
        target.setRoles(Set.of(targetRole));

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_USER");

        assertThrows(UnauthorizedAccessException.class, () -> userService.updateUserRole(request));
    }

    @Test
    void testUpdateUserRole_Admin_AssignHigherRole() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role adminRole = new Role();
        adminRole.setName("ROLE_ADMIN");
        promoter.setRoles(Set.of(adminRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        Role targetRole = new Role();
        targetRole.setName("ROLE_USER");
        target.setRoles(Set.of(targetRole));

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_SUPER_ADMIN"); // Assigning Super Admin!

        assertThrows(UnauthorizedAccessException.class, () -> userService.updateUserRole(request));
    }

    @Test
    void testUpdateUserRole_RoleNotFound() {
        User promoter = new User();
        promoter.setUsername("promoter");
        Role superAdminRole = new Role();
        superAdminRole.setName("ROLE_SUPER_ADMIN");
        promoter.setRoles(Set.of(superAdminRole));
        mockCurrentUser(promoter);

        User target = new User();
        target.setId(20L);
        target.setRoles(Collections.emptySet());

        when(userRepository.findById(20L)).thenReturn(Optional.of(target));
        when(roleRepository.findByName("ROLE_USER")).thenReturn(Optional.empty());

        RoleUpdateRequest request = new RoleUpdateRequest();
        request.setUserId(20L);
        request.setRoleName("ROLE_USER");

        assertThrows(ResourceNotFoundException.class, () -> userService.updateUserRole(request));
    }
}
