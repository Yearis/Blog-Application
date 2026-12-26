package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.request.ForgotPasswordRequest;
import com.yearis.blog_application.payload.request.ResetPasswordRequest;
import com.yearis.blog_application.payload.request.VerificationRequest;
import com.yearis.blog_application.payload.request.ResendOtpRequest;
import com.yearis.blog_application.payload.request.LoginRequest;
import com.yearis.blog_application.payload.request.RegisterRequest;
import com.yearis.blog_application.payload.response.JwtAuthResponse;
import com.yearis.blog_application.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RequiredArgsConstructor
@Tag(name = "Authentication Rest API Endpoints", description = "Operations related to authentication")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    @Value("${spring.jwt.expiration}")
    private long jwtExpirationMs;

    /// --- Authentication Operations ---

    ///  Registration

    // register a user
    @Operation(summary = "Register a user", description = "Create new user")
    @PostMapping("/register")
    public ResponseEntity<String> register(@Valid @RequestBody RegisterRequest registerRequest) throws Exception {

        String response = authService.register(registerRequest);

        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // verify registration
    @Operation(summary = "Verify registration email", description = "Submit OTP sent to email to verify registration and activate user account")
    @PostMapping("/register/verify")
    public ResponseEntity<String> verifyUser(
            @Valid @RequestBody VerificationRequest verificationRequest) {

        String response = authService.verifyUser(verificationRequest);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    // resend verification OTP
    @Operation(summary = "Resend verification OTP", description = "Resend a new verification OTP to the user's email address")
    @PostMapping("/register/resend-otp")
    public ResponseEntity<String> resendVerificationOtp(@Valid @RequestBody ResendOtpRequest request) {

        authService.resendOtp(request);

        return new ResponseEntity<>("Verification OTP has been resent to your email address.", HttpStatus.OK);
    }

    /// Forgot Password

    // request forgot password OTP
    @Operation(summary = "Request forgot password OTP", description = "Initiate password reset by requesting an OTP code to email")
    @PostMapping("/forgot-password/request")
    public ResponseEntity<String> requestForgotPasswordOtp(@Valid @RequestBody ForgotPasswordRequest request) {

        authService.requestForgotPasswordOtp(request);

        return new ResponseEntity<>("Password reset OTP has been sent to your email address.", HttpStatus.OK);
    }

    // reset password with OTP
    @Operation(summary = "Reset password with OTP", description = "Submit OTP and the new password to reset account password")
    @PostMapping("/forgot-password/reset")
    public ResponseEntity<String> resetPasswordWithOtp(@Valid @RequestBody ResetPasswordRequest request) {

        String response = authService.resetPasswordWithOtp(request);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    /// Login

    // login an existing user
    @Operation(summary = "Login a user", description = "Submit email & password to authenticate user")
    @PostMapping("/login")
    public ResponseEntity<String> login(@Valid @RequestBody LoginRequest loginRequest) {

        JwtAuthResponse response = authService.login(loginRequest);

        ResponseCookie cookie = ResponseCookie.from("access_token", response.getToken())
                                            .httpOnly(true)
                                            .secure(cookieSecure)
                                            .sameSite(cookieSameSite)
                                            .path("/")
                                            .maxAge(jwtExpirationMs / 1000)
                                            .build();

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                            .header(HttpHeaders.SET_COOKIE, cookie.toString())
                            .body("Logged in Successfully");
    }

    // logout currently logged in user
    @Operation(summary = "Logout a user", description = "Invalidate current JWT session")
    @PostMapping("/logout")
    public ResponseEntity<String> logout() {

        String response = authService.logout();        

        ResponseCookie cleared = ResponseCookie.from("access_token", "")
                                            .httpOnly(true)
                                            .secure(cookieSecure)
                                            .sameSite(cookieSameSite)
                                            .path("/")
                                            .maxAge(0)
                                            .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cleared.toString())
                .body(response);
    }
}
