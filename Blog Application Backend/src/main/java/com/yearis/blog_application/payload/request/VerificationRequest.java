package com.yearis.blog_application.payload.request;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class VerificationRequest {

    private String email;

    private String otp;

    private LocalDateTime verificationTime;
}
