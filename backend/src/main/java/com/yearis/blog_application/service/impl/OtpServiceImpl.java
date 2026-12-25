package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.payload.OtpDetails;
import com.yearis.blog_application.payload.request.VerificationRequest;
import com.yearis.blog_application.service.OtpService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.extern.slf4j.Slf4j;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class OtpServiceImpl implements OtpService {

    private static final SecureRandom secureRandom = new SecureRandom();
    private static final int MAX_ATTEMPTS = 5;
    private final ConcurrentHashMap<String, OtpDetails> cache = new ConcurrentHashMap<>();
    private final JavaMailSender javaMailSender;

    @Value("${app.email.from}")
    private String senderEmail;

    @Override
    @Transactional
    @Async
    public void sendOtp(String email) {

        // we generate otp here

        String otp = String.format("%06d", secureRandom.nextInt(1000000));
        LocalDateTime expiryTime = LocalDateTime.now().plusMinutes(5);

        cache.put(email, new OtpDetails(otp, expiryTime, 0));
        log.info("Generated OTP for email {}: {}", email, otp);

        // send mail
        SimpleMailMessage mailMessage = new SimpleMailMessage();
        mailMessage.setFrom(senderEmail);
        mailMessage.setTo(email);
        mailMessage.setSubject("Verification Code - Blog Application");
        mailMessage.setText(String.format("""
            Hello,
            
            Your verification code is: %s
            
            This code will expire in 5 minutes.
            If you did not request this, please ignore this email.
            
            Best Regards,
            Blog Application Team
            """, otp)
        );

        javaMailSender.send(mailMessage);

    }

    @Override
    @Transactional(readOnly = true)
    public boolean verifyOtp(VerificationRequest request) {

        if (request == null || request.getEmail() == null || request.getEmail().isBlank()
                || request.getOtp() == null || request.getOtp().isBlank()) {
            throw new BadRequestException("Email and OTP are required");
        }

        String email = request.getEmail();

        // we check if an OTP exists for this email
        OtpDetails details = cache.get(email);

        if (details == null) {
            throw new BadRequestException("No OTP requested or OTP session expired for this email");
        }

        // check expiry first so expired OTPs are removed even on wrong guesses
        if (LocalDateTime.now().isAfter(details.expiryTime())) {
            cache.remove(email);
            throw new BadRequestException("OTP has expired");
        }

        // constant-time comparison to avoid timing attacks
        boolean matches = MessageDigest.isEqual(
                request.getOtp().getBytes(StandardCharsets.UTF_8),
                details.otp().getBytes(StandardCharsets.UTF_8)
        );

        if (matches) {
            cache.remove(email);
            return true;
        }

        // track failed attempts to prevent brute-force guessing
        int newAttempts = details.attempts() + 1;
        if (newAttempts >= MAX_ATTEMPTS) {
            cache.remove(email);
            throw new BadRequestException("Too many invalid OTP attempts. Please request a new OTP.");
        }

        cache.put(email, new OtpDetails(details.otp(), details.expiryTime(), newAttempts));
        return false;
    }
}
