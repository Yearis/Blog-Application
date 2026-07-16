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
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class OtpServiceImpl implements OtpService {

    private static final SecureRandom secureRandom = new SecureRandom();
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

        cache.put(email, new OtpDetails(otp, expiryTime));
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

        // we check if the request we have we need to check if its acceptable
        OtpDetails details = cache.get(request.getEmail());

        if (details == null) {
            throw new BadRequestException("No OTP requested or OTP session expired for this email");
        }

        // first we need to check if otp is correct or not
        if (request.getOtp().equals(details.otp())) {

            // now we check the expiry time
            if (request.getVerificationTime().isAfter(details.expiryTime())) {
                cache.remove(request.getEmail());
                throw new BadRequestException("OTP has expired");
            }

            cache.remove(request.getEmail());
            return true;
        }

        // Do not remove the OTP immediately on incorrect attempt to allow retries
        return false;
    }
}
