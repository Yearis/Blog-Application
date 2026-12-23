package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.VerificationRequest;

public interface OtpService {

    void sendOtp(String email);

    boolean verifyOtp(VerificationRequest request);
}
