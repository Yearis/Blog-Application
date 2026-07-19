package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Role;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.InvalidOtpException;
import com.yearis.blog_application.exception.ResourceConflictException;
import com.yearis.blog_application.mappers.UserMapper;
import com.yearis.blog_application.payload.request.*;
import com.yearis.blog_application.payload.response.JwtAuthResponse;
import com.yearis.blog_application.repository.RoleRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.security.JwtService;
import com.yearis.blog_application.security.UserPrincipal;
import com.yearis.blog_application.service.OtpService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private JwtService jwtService;
    @Mock
    private UserMapper userMapper;
    @Mock
    private OtpService otpService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        authService = new AuthServiceImpl(userRepository, passwordEncoder, authenticationManager, roleRepository, jwtService, userMapper, otpService);
    }

    @Test
    void testRegisterSuccess() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("newuser");
        request.setEmail("new@example.com");
        request.setPassword("password");

        when(userRepository.existsByUsername("newuser")).thenReturn(false);
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password")).thenReturn("encoded");
        User user = new User();
        user.setEmail("new@example.com");
        when(userMapper.mapToEntity(request)).thenReturn(user);

        Role userRole = new Role();
        userRole.setName("ROLE_USER");
        when(roleRepository.findByName("ROLE_USER")).thenReturn(Optional.of(userRole));

        String result = authService.register(request);

        assertEquals("User registered successfully!", result);
        verify(userRepository, times(1)).save(any(User.class));
        verify(otpService, times(1)).sendOtp("new@example.com");
    }

    @Test
    void testRegisterRestrictedUsernameThrowsException() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("deleted_user");

        assertThrows(BadRequestException.class, () -> authService.register(request));
    }

    @Test
    void testRegisterDuplicateUsernameThrowsException() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("taken");
        request.setEmail("email@example.com");

        when(userRepository.existsByUsername("taken")).thenReturn(true);

        assertThrows(ResourceConflictException.class, () -> authService.register(request));
    }

    @Test
    void testVerifyUserSuccess() {
        VerificationRequest request = new VerificationRequest();
        request.setEmail("new@example.com");
        request.setOtp("123456");

        when(otpService.verifyOtp(request)).thenReturn(true);

        User user = new User();
        user.setEmail("new@example.com");
        user.setEmailVerified(false);
        when(userRepository.findByUsernameOrEmail("new@example.com", "new@example.com")).thenReturn(Optional.of(user));

        String result = authService.verifyUser(request);

        assertEquals("Email verified", result);
        assertTrue(user.isEmailVerified());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testVerifyUserInvalidOtpThrowsException() {
        VerificationRequest request = new VerificationRequest();
        request.setEmail("new@example.com");
        request.setOtp("000000");

        when(otpService.verifyOtp(request)).thenReturn(false);

        assertThrows(InvalidOtpException.class, () -> authService.verifyUser(request));
    }

    @Test
    void testResendOtpSuccess() {
        ResendOtpRequest request = new ResendOtpRequest();
        request.setEmail("new@example.com");

        User user = new User();
        user.setEmail("new@example.com");
        user.setEmailVerified(false);

        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.of(user));

        authService.resendOtp(request);

        verify(otpService, times(1)).sendOtp("new@example.com");
    }

    @Test
    void testResendOtpAlreadyVerifiedThrowsException() {
        ResendOtpRequest request = new ResendOtpRequest();
        request.setEmail("new@example.com");

        User user = new User();
        user.setEmail("new@example.com");
        user.setEmailVerified(true);

        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.of(user));

        assertThrows(BadRequestException.class, () -> authService.resendOtp(request));
    }

    @Test
    void testRequestForgotPasswordOtp() {
        ForgotPasswordRequest request = new ForgotPasswordRequest();
        request.setEmail("new@example.com");

        User user = new User();
        user.setEmail("new@example.com");

        when(userRepository.findByUsernameOrEmail("new@example.com", "new@example.com")).thenReturn(Optional.of(user));

        authService.requestForgotPasswordOtp(request);

        verify(otpService, times(1)).sendOtp("new@example.com");
    }

    @Test
    void testResetPasswordWithOtpSuccess() {
        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setEmail("new@example.com");
        request.setOtp("123456");
        request.setNewPassword("newpass");
        request.setConfirmationNewPassword("newpass");

        when(otpService.verifyOtp(any(VerificationRequest.class))).thenReturn(true);

        User user = new User();
        user.setEmail("new@example.com");
        user.setPassword("hashed_old");
        user.setPasswordVersion(1);

        when(userRepository.findByUsernameOrEmail("new@example.com", "new@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("newpass", "hashed_old")).thenReturn(false);
        when(passwordEncoder.encode("newpass")).thenReturn("hashed_new");

        String result = authService.resetPasswordWithOtp(request);

        assertEquals("Password successfully reset", result);
        assertEquals("hashed_new", user.getPassword());
        assertEquals(2, user.getPasswordVersion());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testResetPasswordWithOtpMismatchThrowsException() {
        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setEmail("new@example.com");
        request.setOtp("123456");
        request.setNewPassword("newpass");
        request.setConfirmationNewPassword("different");

        assertThrows(ResourceConflictException.class, () -> authService.resetPasswordWithOtp(request));
    }

    @Test
    void testResetPasswordWithOtpSamePasswordThrowsException() {
        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setEmail("new@example.com");
        request.setOtp("123456");
        request.setNewPassword("oldpass");
        request.setConfirmationNewPassword("oldpass");

        when(otpService.verifyOtp(any(VerificationRequest.class))).thenReturn(true);

        User user = new User();
        user.setEmail("new@example.com");
        user.setPassword("hashed_old");

        when(userRepository.findByUsernameOrEmail("new@example.com", "new@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("oldpass", "hashed_old")).thenReturn(true);

        assertThrows(BadRequestException.class, () -> authService.resetPasswordWithOtp(request));
    }

    @Test
    @SuppressWarnings("unchecked")
    void testLoginSuccess() {
        LoginRequest request = new LoginRequest();
        request.setUsernameOrEmail("user");
        request.setPassword("pass");

        User user = new User();
        user.setUsername("user");
        user.setPasswordVersion(1);
        user.setEmailVerified(true);
        UserPrincipal principal = new UserPrincipal(user);

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(authentication);
        when(authentication.getPrincipal()).thenReturn(principal);
        when(jwtService.generateToken(any(Map.class), eq(principal))).thenReturn("jwt_token");

        JwtAuthResponse response = authService.login(request);

        assertNotNull(response);
        assertEquals("jwt_token", response.getToken());
    }

    @Test
    void testLogoutSuccess() {
        SecurityContextHolder.setContext(securityContext);
        when(securityContext.getAuthentication()).thenReturn(authentication);

        User user = new User();
        user.setId(10L);
        user.setPasswordVersion(1);
        UserPrincipal principal = new UserPrincipal(user);

        when(authentication.getPrincipal()).thenReturn(principal);
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        String result = authService.logout();

        assertEquals("Logged out successfully", result);
        assertEquals(2, user.getPasswordVersion());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    void testLogoutUnauthenticatedThrowsException() {
        SecurityContextHolder.setContext(securityContext);
        when(securityContext.getAuthentication()).thenReturn(null);

        assertThrows(BadRequestException.class, () -> authService.logout());
    }
}
