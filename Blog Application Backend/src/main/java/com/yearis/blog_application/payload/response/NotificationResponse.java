package com.yearis.blog_application.payload.response;

import com.yearis.blog_application.enums.NotificationType;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class NotificationResponse {

    private Long id;
    private Long senderId;
    private String senderName;
    private NotificationType type;
    private Long targetId;
    private String message; // will be built in the service layers of targets
    private boolean isRead;
    private LocalDateTime createdAt;
}
