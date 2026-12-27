package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Notification;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.NotificationMapper;
import com.yearis.blog_application.payload.response.NotificationResponse;
import com.yearis.blog_application.repository.NotificationRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.SseService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceImplTest {

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private NotificationMapper notificationMapper;
    @Mock
    private SseService sseService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private NotificationServiceImpl notificationService;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationServiceImpl(notificationRepository, userRepository, notificationMapper, sseService);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testCreateNotificationSuccess() {
        User sender = new User();
        sender.setId(1L);
        User recipient = new User();
        recipient.setId(2L);

        when(userRepository.findById(1L)).thenReturn(Optional.of(sender));
        when(userRepository.findById(2L)).thenReturn(Optional.of(recipient));

        NotificationResponse response = new NotificationResponse();
        when(notificationMapper.mapToResponse(any(Notification.class))).thenReturn(response);

        notificationService.createNotification(1L, 2L, 10L, NotificationType.LIKE_POST);

        verify(notificationRepository, times(1)).save(any(Notification.class));
        verify(sseService, times(1)).sendNotification(eq(2L), eq(response));
    }

    @Test
    void testFindNotificationsByRecipientWithType() {
        User currentUser = new User();
        currentUser.setId(2L);
        currentUser.setUsername("recipient");
        mockCurrentUser(currentUser);

        Notification notification = new Notification();
        Page<Notification> page = new PageImpl<>(List.of(notification));

        when(notificationRepository.findByRecipientIdAndType(eq(2L), eq(NotificationType.LIKE_POST), any(Pageable.class))).thenReturn(page);
        when(notificationMapper.mapToResponse(notification)).thenReturn(new NotificationResponse());

        List<NotificationResponse> result = notificationService.findNotificationsByRecipient(NotificationType.LIKE_POST, 0, 10);

        assertNotNull(result);
        assertEquals(1, result.size());
    }

    @Test
    void testFindNotificationsByRecipientWithoutType() {
        User currentUser = new User();
        currentUser.setId(2L);
        currentUser.setUsername("recipient");
        mockCurrentUser(currentUser);

        Notification notification = new Notification();
        Page<Notification> page = new PageImpl<>(List.of(notification));

        when(notificationRepository.findByRecipientId(eq(2L), any(Pageable.class))).thenReturn(page);
        when(notificationMapper.mapToResponse(notification)).thenReturn(new NotificationResponse());

        List<NotificationResponse> result = notificationService.findNotificationsByRecipient(null, 0, 10);

        assertNotNull(result);
        assertEquals(1, result.size());
    }

    @Test
    void testDeleteNotificationSuccess() {
        User currentUser = new User();
        currentUser.setId(2L);
        currentUser.setUsername("recipient");
        mockCurrentUser(currentUser);

        Notification notification = new Notification();
        notification.setRecipient(currentUser);
        when(notificationRepository.findById(100L)).thenReturn(Optional.of(notification));

        notificationService.deleteNotification(100L);

        verify(notificationRepository, times(1)).delete(notification);
    }

    @Test
    void testMarkAsReadSuccess() {
        User currentUser = new User();
        currentUser.setId(2L);
        currentUser.setUsername("recipient");
        mockCurrentUser(currentUser);

        Notification notification = new Notification();
        notification.setRecipient(currentUser);
        notification.setRead(false);

        when(notificationRepository.findById(100L)).thenReturn(Optional.of(notification));

        notificationService.markAsRead(100L);

        assertTrue(notification.isRead());
        verify(notificationRepository, times(1)).save(notification);
    }

    @Test
    void testMarkAsReadUnauthorizedThrowsException() {
        User currentUser = new User();
        currentUser.setId(2L);
        currentUser.setUsername("recipient");
        mockCurrentUser(currentUser);

        User otherUser = new User();
        otherUser.setId(3L);

        Notification notification = new Notification();
        notification.setRecipient(otherUser);

        when(notificationRepository.findById(100L)).thenReturn(Optional.of(notification));

        assertThrows(UnauthorizedAccessException.class, () -> notificationService.markAsRead(100L));
    }

    @Test
    void testMarkAllAsRead() {
        User currentUser = new User();
        currentUser.setId(2L);
        currentUser.setUsername("recipient");
        mockCurrentUser(currentUser);

        notificationService.markAllAsRead();

        verify(notificationRepository, times(1)).markAllAsReadByRecipientId(2L);
    }
}
