package com.yearis.blog_application.controller;

import com.yearis.blog_application.service.CommentService;
import com.yearis.blog_application.service.PostService;
import com.yearis.blog_application.service.UserService;
import com.yearis.blog_application.payload.request.RoleUpdateRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RequiredArgsConstructor
@Tag(name = "Admin Rest API Endpoints", description = "Operations restricted to system administrators")
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
public class AdminController {

    private final UserService userService;
    private final PostService postService;
    private final CommentService commentService;

    @Operation(summary = "Update user role", description = "Updates a user's role. Restricted to higher rank than target user.")
    @PutMapping("/users/role")
    public ResponseEntity<String> updateUserRole(@Valid @RequestBody RoleUpdateRequest request) {
        String message = userService.updateUserRole(request);
        return new ResponseEntity<>(message, HttpStatus.OK);
    }

    @Operation(summary = "Ban a user", description = "Bans the user and invalidates all their active login sessions immediately.")
    @PutMapping("/users/{userId}/ban")
    public ResponseEntity<String> banUser(@PathVariable Long userId) {

        userService.banUser(userId);

        return new ResponseEntity<>("User has been banned and logged out successfully.", HttpStatus.OK);
    }

    @Operation(summary = "Unban a user", description = "Lifts the ban off a user account.")
    @PutMapping("/users/{userId}/unban")
    public ResponseEntity<String> unbanUser(@PathVariable Long userId) {

        userService.unbanUser(userId);

        return new ResponseEntity<>("User has been unbanned successfully.", HttpStatus.OK);
    }

    @Operation(summary = "Restore a deleted user", description = "Restores a soft-deleted user account.")
    @PutMapping("/users/{userId}/restore")
    public ResponseEntity<String> restoreUser(@PathVariable Long userId) {

        userService.restoreUser(userId);

        return new ResponseEntity<>("User account has been restored successfully.", HttpStatus.OK);
    }

    // --- Post Moderation ---

    @Operation(summary = "Admin delete post", description = "Moderates and soft-deletes a post, notifying the author.")
    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<String> deletePostByAdmin(@PathVariable Long postId) {

        postService.deletePost(postId);

        return new ResponseEntity<>("Post has been removed by administrator.", HttpStatus.OK);
    }

    @Operation(summary = "Admin restore post", description = "Restores a soft-deleted post and syncs its recommendation vectors.")
    @PutMapping("/posts/{postId}/restore")
    public ResponseEntity<String> restorePostByAdmin(@PathVariable Long postId) {

        postService.restorePost(postId);

        return new ResponseEntity<>("Post has been restored successfully.", HttpStatus.OK);
    }

    // --- Comment Moderation ---

    @Operation(summary = "Admin delete comment", description = "Moderates and soft-deletes a comment on a post.")
    @DeleteMapping("/posts/{postId}/comments/{commentId}")
    public ResponseEntity<String> deleteCommentByAdmin(@PathVariable Long postId, @PathVariable Long commentId) {

        commentService.deleteComment(postId, commentId);
        
        return new ResponseEntity<>("Comment has been removed by administrator.", HttpStatus.OK);
    }

    @Operation(summary = "Admin restore comment", description = "Restores a soft-deleted comment.")
    @PutMapping("/comments/{commentId}/restore")
    public ResponseEntity<String> restoreCommentByAdmin(@PathVariable Long commentId) {

        commentService.restoreComment(commentId);
        
        return new ResponseEntity<>("Comment has been restored successfully.", HttpStatus.OK);
    }
}
