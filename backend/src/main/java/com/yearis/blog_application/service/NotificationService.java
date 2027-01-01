package com.yearis.blog_application.service;

import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.payload.response.NotificationResponse;

import java.util.List;

public interface NotificationService {

    void createNotification(Long senderId, Long recipientId, Long targetId, NotificationType type);

    List<NotificationResponse> findNotificationsByRecipient(NotificationType type, int pageNo, int pageSize);

    void deleteNotification(Long notificationId);

    void markAsRead(Long notificationId);

    // no param except the current user id/ recipient id required
    void markAllAsRead();

    long getUnreadCount();
}
