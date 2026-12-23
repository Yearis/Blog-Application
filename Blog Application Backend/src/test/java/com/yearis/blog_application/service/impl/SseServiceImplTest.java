package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.payload.response.NotificationResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.MockedConstruction;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.lang.reflect.Field;
import java.util.Map;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SuppressWarnings("unchecked")
class SseServiceImplTest {

    private SseServiceImpl sseService;

    @BeforeEach
    void setUp() {
        sseService = new SseServiceImpl();
    }

    private Map<Long, SseEmitter> getEmittersMap() throws Exception {
        Field field = SseServiceImpl.class.getDeclaredField("emitters");
        field.setAccessible(true);
        return (Map<Long, SseEmitter>) field.get(sseService);
    }

    @Test
    void testSubscribeAndSendNotification() throws Exception {
        SseEmitter emitter = sseService.subscribe(1L);
        assertNotNull(emitter);

        Map<Long, SseEmitter> emitters = getEmittersMap();
        assertTrue(emitters.containsKey(1L));

        NotificationResponse response = new NotificationResponse();
        response.setId(10L);
        response.setMessage("Hello");

        assertDoesNotThrow(() -> sseService.sendNotification(1L, response));
    }

    @Test
    void testSubscribe_OnCompletionRemovesEmitter() throws Exception {
        try (MockedConstruction<SseEmitter> mocked = mockConstruction(SseEmitter.class)) {
            SseEmitter emitter = sseService.subscribe(1L);
            assertNotNull(emitter);

            Map<Long, SseEmitter> emitters = getEmittersMap();
            assertTrue(emitters.containsKey(1L));

            SseEmitter mockEmitter = mocked.constructed().get(0);
            ArgumentCaptor<Runnable> callbackCaptor = ArgumentCaptor.forClass(Runnable.class);
            verify(mockEmitter).onCompletion(callbackCaptor.capture());

            // Run the callback
            callbackCaptor.getValue().run();

            assertFalse(emitters.containsKey(1L));
        }
    }

    @Test
    @SuppressWarnings("rawtypes")
    void testSubscribe_OnErrorRemovesEmitter() throws Exception {
        try (MockedConstruction<SseEmitter> mocked = mockConstruction(SseEmitter.class)) {
            SseEmitter emitter = sseService.subscribe(1L);
            assertNotNull(emitter);

            Map<Long, SseEmitter> emitters = getEmittersMap();
            assertTrue(emitters.containsKey(1L));

            SseEmitter mockEmitter = mocked.constructed().get(0);
            ArgumentCaptor<Consumer> callbackCaptor = ArgumentCaptor.forClass(Consumer.class);
            verify(mockEmitter).onError(callbackCaptor.capture());

            callbackCaptor.getValue().accept(new RuntimeException("Test error"));

            assertFalse(emitters.containsKey(1L));
        }
    }

    @Test
    void testSubscribe_OnTimeoutRemovesEmitter() throws Exception {
        try (MockedConstruction<SseEmitter> mocked = mockConstruction(SseEmitter.class)) {
            SseEmitter emitter = sseService.subscribe(1L);
            assertNotNull(emitter);

            Map<Long, SseEmitter> emitters = getEmittersMap();
            assertTrue(emitters.containsKey(1L));

            SseEmitter mockEmitter = mocked.constructed().get(0);
            ArgumentCaptor<Runnable> callbackCaptor = ArgumentCaptor.forClass(Runnable.class);
            verify(mockEmitter).onTimeout(callbackCaptor.capture());

            // Run the callback
            callbackCaptor.getValue().run();

            assertFalse(emitters.containsKey(1L));
        }
    }

    @Test
    void testSendNotification_WhenNoEmitterExists() {
        NotificationResponse response = new NotificationResponse();
        response.setId(10L);
        response.setMessage("No Subscriber");

        assertDoesNotThrow(() -> sseService.sendNotification(99L, response));
    }

    @Test
    void testSendNotification_IOExceptionRemovesEmitter() throws Exception {
        
        SseEmitter mockEmitter = mock(SseEmitter.class);
        doThrow(new IOException("Connection lost")).when(mockEmitter).send(any(SseEmitter.SseEventBuilder.class));

        Map<Long, SseEmitter> emitters = getEmittersMap();
        emitters.put(1L, mockEmitter);

        NotificationResponse response = new NotificationResponse();
        response.setId(10L);
        response.setMessage("Failed Send");

        assertDoesNotThrow(() -> sseService.sendNotification(1L, response));
        assertFalse(emitters.containsKey(1L));
    }

    @Test
    void testSubscribe_HandshakeIOExceptionRemovesEmitter() throws Exception {
        try (MockedConstruction<SseEmitter> mocked = mockConstruction(SseEmitter.class, (mockEmitter, context) -> {
            try {
                doThrow(new IOException("Handshake failed")).when(mockEmitter).send(any(SseEmitter.SseEventBuilder.class));
            } catch (IOException ignored) {}
        })) {
            SseEmitter emitter = sseService.subscribe(1L);
            assertNotNull(emitter);

            Map<Long, SseEmitter> emitters = getEmittersMap();
            assertFalse(emitters.containsKey(1L));
        }
    }
}
