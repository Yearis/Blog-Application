package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Notification;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.NotificationMapper;
import com.yearis.blog_application.payload.response.NotificationResponse;
import com.yearis.blog_application.repository.NotificationRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.NotificationService;
import com.yearis.blog_application.service.SseService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationMapper notificationMapper;
    private final SseService sseService;

    // get our current user
    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail).orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Override
    @Async
    @Transactional
    public void createNotification(Long senderId, Long recipientId, Long targetId, NotificationType type) {

        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        User recipient = userRepository.findById(recipientId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        Notification notification = Notification.builder()
                .sender(sender)
                .recipient(recipient)
                .type(type)
                .targetId(targetId)
                .build();

        notificationRepository.save(notification);

        NotificationResponse response = notificationMapper.mapToResponse(notification);

        sseService.sendNotification(recipient.getId(), response);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> findNotificationsByRecipient(NotificationType type, int pageNo, int pageSize) {

        User currentuser = currentUser();

        if (type == NotificationType.REPORT) {
            boolean isAdmin = currentuser.getRoles().stream()
                    .anyMatch(role -> role.getName().equals("ROLE_ADMIN"));
            if (!isAdmin) {
                throw new UnauthorizedAccessException("You do not have permission to view report notifications");
            }
        }

        Sort sort = Sort.by("createdAt").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Notification> notifications;
        if (type != null) {
            notifications = notificationRepository.findByRecipientIdAndType(currentuser.getId(), type, pageable);
        } else {
            notifications = notificationRepository.findByRecipientId(currentuser.getId(), pageable);
        }

        return notifications.stream()
                .map(notificationMapper::mapToResponse)
                .toList();
    }

    @Override
    @Transactional
    public void deleteNotification(Long notificationId) {

        User currentUser = currentUser();

        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "notification Id", notificationId));

        if (!notification.getRecipient().getId().equals(currentUser.getId())) {
            throw new UnauthorizedAccessException("You cannot delete someone else's notifications");
        }

        notificationRepository.delete(notification);
    }

    @Override
    @Transactional
    public void markAsRead(Long notificationId) {

        User currentUser = currentUser();

        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "notification Id", notificationId));

        if (!notification.getRecipient().getId().equals(currentUser.getId())) {
            throw new UnauthorizedAccessException("You cannot read someone else's notifications");
        }

        notification.setRead(true);

        notificationRepository.save(notification);
    }

    @Override
    @Transactional
    public void markAllAsRead() {

        User currentUser = currentUser();

        notificationRepository.markAllAsReadByRecipientId(currentUser.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount() {
        User currentUser = currentUser();
        return notificationRepository.countByRecipientIdAndIsReadFalse(currentUser.getId());
    }
}
