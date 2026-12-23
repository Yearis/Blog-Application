package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.payload.OtpDetails;
import com.yearis.blog_application.payload.request.VerificationRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OtpServiceImplTest {

    @Mock
    private JavaMailSender javaMailSender;

    private OtpServiceImpl otpService;

    @BeforeEach
    void setUp() {
        otpService = new OtpServiceImpl(javaMailSender);
        ReflectionTestUtils.setField(otpService, "senderEmail", "sender@example.com");
    }

    @Test
    void testSendOtp() {
        String email = "test@example.com";
        otpService.sendOtp(email);
        verify(javaMailSender, times(1)).send(any(SimpleMailMessage.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void testVerifyOtpSuccess() {
        String email = "test@example.com";
        otpService.sendOtp(email);
        ConcurrentHashMap<String, OtpDetails> cache = (ConcurrentHashMap<String, OtpDetails>) ReflectionTestUtils.getField(otpService, "cache");
        assertNotNull(cache);
        OtpDetails details = cache.get(email);
        assertNotNull(details);

        VerificationRequest request = new VerificationRequest();
        request.setEmail(email);
        request.setOtp(details.otp());
        request.setVerificationTime(LocalDateTime.now());

        assertTrue(otpService.verifyOtp(request));
        assertNull(cache.get(email));
    }

    @Test
    @SuppressWarnings("unchecked")
    void testVerifyOtpExpired() {
        String email = "test@example.com";
        otpService.sendOtp(email);
        ConcurrentHashMap<String, OtpDetails> cache = (ConcurrentHashMap<String, OtpDetails>) ReflectionTestUtils.getField(otpService, "cache");
        assertNotNull(cache);
        OtpDetails details = cache.get(email);
        assertNotNull(details);

        VerificationRequest request = new VerificationRequest();
        request.setEmail(email);
        request.setOtp(details.otp());
        request.setVerificationTime(LocalDateTime.now().plusMinutes(10));

        assertThrows(BadRequestException.class, () -> otpService.verifyOtp(request));
        assertNull(cache.get(email));
    }

    @Test
    @SuppressWarnings("unchecked")
    void testVerifyOtpInvalidDoesNotRemove() {
        String email = "test@example.com";
        otpService.sendOtp(email);
        ConcurrentHashMap<String, OtpDetails> cache = (ConcurrentHashMap<String, OtpDetails>) ReflectionTestUtils.getField(otpService, "cache");
        assertNotNull(cache);

        VerificationRequest request = new VerificationRequest();
        request.setEmail(email);
        request.setOtp("000000");
        request.setVerificationTime(LocalDateTime.now());

        assertFalse(otpService.verifyOtp(request));
        assertNotNull(cache.get(email));
    }

    @Test
    void testVerifyOtpNoRequest() {
        VerificationRequest request = new VerificationRequest();
        request.setEmail("none@example.com");
        request.setOtp("123456");
        request.setVerificationTime(LocalDateTime.now());

        assertThrows(BadRequestException.class, () -> otpService.verifyOtp(request));
    }
}
