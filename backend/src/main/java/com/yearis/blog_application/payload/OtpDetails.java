package com.yearis.blog_application.payload;

import java.time.LocalDateTime;

public record OtpDetails(String otp, LocalDateTime expiryTime, int attempts) {}
