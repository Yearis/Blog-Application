package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.response.NotificationResponse;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

public interface SseService {
    SseEmitter subscribe(Long userId);

    void sendNotification(Long recipientId, NotificationResponse response);
}
