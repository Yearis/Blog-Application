package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.payload.response.NotificationResponse;
import com.yearis.blog_application.service.SseService;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SseServiceImpl implements SseService {

    // Map to store active connections
    private final Map<Long, SseEmitter> emitters = new ConcurrentHashMap<>();

    @Override
    public SseEmitter subscribe(Long userId) {

        // Emitter timeout set to 30 minutes (1800000 ms)
        SseEmitter emitter = new SseEmitter(1800000L);

        // Clean up only if this emitter is still the active one for userId
        emitter.onCompletion(() -> emitters.remove(userId, emitter));
        emitter.onTimeout(() -> emitters.remove(userId, emitter));
        emitter.onError((e) -> emitters.remove(userId, emitter));
        emitters.put(userId, emitter);

        // Send initial connection handshake (required by browsers)
        try {
            emitter.send(SseEmitter.event().name("connection").data("connected"));
        } catch (IOException e) {
            emitters.remove(userId, emitter);
        }
        return emitter;
    }
    @Override
    public void sendNotification(Long recipientId, NotificationResponse response) {

        SseEmitter emitter = emitters.get(recipientId);

        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event().name("notification").data(response));
            } catch (IOException e) {
                // Remove broken connection
                emitters.remove(recipientId);
            }
        }
    }
}
