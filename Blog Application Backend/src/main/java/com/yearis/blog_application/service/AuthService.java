package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.ForgotPasswordRequest;
import com.yearis.blog_application.payload.request.LoginRequest;
import com.yearis.blog_application.payload.request.RegisterRequest;
import com.yearis.blog_application.payload.request.ResetPasswordRequest;
import com.yearis.blog_application.payload.request.VerificationRequest;
import com.yearis.blog_application.payload.request.ResendOtpRequest;
import com.yearis.blog_application.payload.response.JwtAuthResponse;

public interface AuthService {
    
    // registration
    String register(RegisterRequest request) throws Exception;

    // verify registration email
    String verifyUser(VerificationRequest request);

    // resend verification OTP
    void resendOtp(ResendOtpRequest request);

    // forgot password OTP request
    void requestForgotPasswordOtp(ForgotPasswordRequest request);

    // reset password with OTP
    String resetPasswordWithOtp(ResetPasswordRequest request);

    // login
    JwtAuthResponse login(LoginRequest request);

    // logout
    String logout();
}
