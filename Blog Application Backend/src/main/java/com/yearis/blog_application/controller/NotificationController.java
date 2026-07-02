package com.yearis.blog_application.controller;

import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.payload.response.NotificationResponse;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.NotificationService;
import com.yearis.blog_application.service.SseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Objects;

@Tag(name = "Notification Rest API Endpoints", description = "Operations related to real-time notifications and subscriptions")
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/notifications")
public class NotificationController {

    private final SseService sseService;
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    // Retrieve current logged-in user securely
    private User currentUser() {
        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    // Subscribe to SSE stream
    @Operation(summary = "Subscribe to notifications stream", description = "Establish a Server-Sent Events connection for real-time notifications")
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamNotifications() {
        User currentUser = currentUser();
        return sseService.subscribe(currentUser.getId());
    }

    // Get notifications for current user
    @Operation(summary = "Get user notifications", description = "Retrieve a paginated list of notifications for the logged-in user")
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getNotifications(
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {
        
        List<NotificationResponse> notifications = notificationService.findNotificationsByRecipient(pageNo, pageSize);
        return new ResponseEntity<>(notifications, HttpStatus.OK);
    }

    // Mark single notification as read
    @Operation(summary = "Mark notification as read", description = "Mark a specific notification as read by its ID")
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<String> markAsRead(
            @Parameter(description = "ID of the notification to mark as read") @PathVariable Long notificationId) {
        
        notificationService.markAsRead(notificationId);
        return new ResponseEntity<>("Notification marked as read", HttpStatus.OK);
    }

    // Mark all notifications as read
    @Operation(summary = "Mark all notifications as read", description = "Mark all notifications for the logged-in user as read")
    @PatchMapping("/read-all")
    public ResponseEntity<String> markAllAsRead() {
        
        notificationService.markAllAsRead();
        return new ResponseEntity<>("All notifications marked as read", HttpStatus.OK);
    }

    // Delete single notification
    @Operation(summary = "Delete notification", description = "Permanently remove a notification by its ID")
    @DeleteMapping("/{notificationId}")
    public ResponseEntity<String> deleteNotification(
            @Parameter(description = "ID of the notification to delete") @PathVariable Long notificationId) {
        
        notificationService.deleteNotification(notificationId);
        return new ResponseEntity<>("Notification deleted", HttpStatus.OK);
    }
}
