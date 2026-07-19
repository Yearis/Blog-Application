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
import com.yearis.blog_application.service.AuthService;
import com.yearis.blog_application.service.OtpService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Set;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final RoleRepository roleRepository;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final OtpService otpService;

    @Override
    @Transactional
    public String register(RegisterRequest request) {

        String username = request.getUsername();
        if (username != null && (
                username.equalsIgnoreCase("deleted_user") ||
                username.equalsIgnoreCase("[deleted]") ||
                username.equalsIgnoreCase("[deleted_user]") ||
                username.equalsIgnoreCase("[banned_user]"))) {
            throw new BadRequestException("Username contains a restricted term.");
        }

        // first we check if the username or password is already used or not
        if (userRepository.existsByEmail(request.getEmail()) ||
                userRepository.existsByUsername(request.getUsername())) {

            throw new ResourceConflictException("Username or email already taken");
        }

        // this will successfully create the user fields like username, email and pw to
        // entity
        User user = userMapper.mapToEntity(request);

        user.setPassword(passwordEncoder.encode(request.getPassword()));

        Role userRole = roleRepository.findByName("ROLE_USER")
                .orElseThrow(() -> new RuntimeException("Error: Role not found"));

        user.setRoles(Set.of(userRole));

        userRepository.save(user);

        otpService.sendOtp(user.getEmail());

        return "User registered successfully!";
    }

    @Override
    @Transactional
    public String verifyUser(VerificationRequest request) {

        boolean verified = otpService.verifyOtp(request);

        if (!verified) {
            throw new InvalidOtpException("Invalid or expired OTP");
        }

        User newUser = userRepository.findByUsernameOrEmail(request.getEmail(), request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        newUser.setEmailVerified(true);

        userRepository.save(newUser);

        return "Email verified";
    }

    @Override
    @Transactional
    public void resendOtp(ResendOtpRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + request.getEmail()));

        if (user.isEmailVerified()) {
            throw new BadRequestException("Email is already verified");
        }

        otpService.sendOtp(request.getEmail());
    }

    @Override
    @Transactional
    public void requestForgotPasswordOtp(ForgotPasswordRequest request) {

        User user = userRepository.findByUsernameOrEmail(request.getEmail(), request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + request.getEmail()));

        otpService.sendOtp(user.getEmail());
    }

    @Override
    @Transactional
    public String resetPasswordWithOtp(ResetPasswordRequest request) {

        if (!request.getNewPassword().equals(request.getConfirmationNewPassword())) {
            throw new ResourceConflictException("New password and confirmation password must match");
        }

        VerificationRequest verificationRequest = new VerificationRequest();
        verificationRequest.setEmail(request.getEmail());
        verificationRequest.setOtp(request.getOtp());
        verificationRequest.setVerificationTime(java.time.LocalDateTime.now());

        boolean verified = otpService.verifyOtp(verificationRequest);
        if (!verified) {
            throw new com.yearis.blog_application.exception.InvalidOtpException("Invalid or expired OTP");
        }

        User user = userRepository.findByUsernameOrEmail(request.getEmail(), request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new BadRequestException("New password cannot be same as old password");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setPasswordVersion(user.getPasswordVersion() + 1); // Invalidate active JWT sessions

        userRepository.save(user);

        return "Password successfully reset";
    }

    @Override
    @Transactional(readOnly = true)
    public JwtAuthResponse login(LoginRequest request) {

        // we authenticate our user
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsernameOrEmail(), request.getPassword()));

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        java.util.Map<String, Object> claims = new java.util.HashMap<>();
        assert principal != null;
        claims.put("passwordVersion", principal.getPasswordVersion());

        String token = jwtService.generateToken(claims, principal);

        return new JwtAuthResponse(token);
    }

    @Override
    @Transactional
    public String logout() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal(User user1)) {
            User user = userRepository.findById(user1.getId())
                    .orElseThrow(() -> new UsernameNotFoundException("User not found"));
            user.setPasswordVersion(user.getPasswordVersion() + 1);
            userRepository.save(user);
            return "Logged out successfully";
        }
        throw new BadRequestException("User not authenticated");
    }
}
