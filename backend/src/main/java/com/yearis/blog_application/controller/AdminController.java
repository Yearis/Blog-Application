package com.yearis.blog_application.controller;

import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.payload.request.AppealReviewRequest;
import com.yearis.blog_application.payload.request.ModerationActionRequest;
import com.yearis.blog_application.payload.request.RoleUpdateRequest;
import com.yearis.blog_application.payload.response.*;
import com.yearis.blog_application.service.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@Tag(name = "Admin Rest API Endpoints", description = "Operations restricted to system administrators")
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
public class AdminController {

    private final UserService userService;
    private final PostService postService;
    private final CommentService commentService;
    private final ReportService reportService;
    private final ModerationService moderationService;
    private final AppealService appealService;

    // --- Overview Stats ---

    @Operation(summary = "Get admin dashboard stats", description = "Returns total users, total active posts, banned users, and pending reports")
    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> getStats() {
        return ResponseEntity.ok(moderationService.getAdminStats());
    }

    // --- User Management ---

    @Operation(summary = "Update user role", description = "Updates a user's role. Restricted to higher rank than target user.")
    @PutMapping("/users/role")
    public ResponseEntity<String> updateUserRole(@Valid @RequestBody RoleUpdateRequest request) {
        String message = userService.updateUserRole(request);
        return new ResponseEntity<>(message, HttpStatus.OK);
    }

    @Operation(summary = "Ban a user", description = "Bans the user, invalidates active sessions, and optionally logs the moderation reason.")
    @PutMapping("/users/{userId}/ban")
    public ResponseEntity<String> banUser(
            @PathVariable Long userId,
            @Valid @RequestBody(required = false) ModerationActionRequest request) {

        userService.banUser(userId);
        moderationService.logAction(ModerationActionType.BAN_USER, request, userId, null, null);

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

    @Operation(summary = "Get banned users", description = "List all currently banned users for quick unban.")
    @GetMapping("/users/banned")
    public ResponseEntity<List<UserProfileResponse>> getBannedUsers() {
        return ResponseEntity.ok(moderationService.getBannedUsers());
    }

    @Operation(summary = "Get deleted users", description = "List all soft-deleted users for quick restore.")
    @GetMapping("/users/deleted")
    public ResponseEntity<List<UserProfileResponse>> getDeletedUsers() {
        return ResponseEntity.ok(moderationService.getDeletedUsers());
    }

    // --- Post Moderation ---

    @Operation(summary = "Admin delete post", description = "Moderates and soft-deletes a post, notifying the author and optionally logging the reason.")
    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<String> deletePostByAdmin(
            @PathVariable Long postId,
            @Valid @RequestBody(required = false) ModerationActionRequest request) {

        postService.deletePost(postId);
        moderationService.logAction(ModerationActionType.DELETE_POST, request, null, postId, null);

        return new ResponseEntity<>("Post has been removed by administrator.", HttpStatus.OK);
    }

    @Operation(summary = "Admin restore post", description = "Restores a soft-deleted post and syncs its recommendation vectors.")
    @PutMapping("/posts/{postId}/restore")
    public ResponseEntity<String> restorePostByAdmin(@PathVariable Long postId) {

        postService.restorePost(postId);

        return new ResponseEntity<>("Post has been restored successfully.", HttpStatus.OK);
    }

    @Operation(summary = "Get deleted posts", description = "List soft-deleted posts (paginated) for one-click restore.")
    @GetMapping("/posts/deleted")
    public ResponseEntity<List<PostResponse>> getDeletedPosts(
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {
        return ResponseEntity.ok(moderationService.getDeletedPosts(pageNo, pageSize));
    }

    // --- Comment Moderation ---

    @Operation(summary = "Admin delete comment", description = "Moderates and soft-deletes a comment on a post, optionally logging the reason.")
    @DeleteMapping("/posts/{postId}/comments/{commentId}")
    public ResponseEntity<String> deleteCommentByAdmin(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @Valid @RequestBody(required = false) ModerationActionRequest request) {

        commentService.deleteComment(postId, commentId);
        moderationService.logAction(ModerationActionType.DELETE_COMMENT, request, null, postId, commentId);

        return new ResponseEntity<>("Comment has been removed by administrator.", HttpStatus.OK);
    }

    @Operation(summary = "Admin restore comment", description = "Restores a soft-deleted comment.")
    @PutMapping("/comments/{commentId}/restore")
    public ResponseEntity<String> restoreCommentByAdmin(@PathVariable Long commentId) {

        commentService.restoreComment(commentId);

        return new ResponseEntity<>("Comment has been restored successfully.", HttpStatus.OK);
    }

    @Operation(summary = "Get deleted comments", description = "List soft-deleted comments (paginated) for one-click restore.")
    @GetMapping("/comments/deleted")
    public ResponseEntity<List<CommentResponse>> getDeletedComments(
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {
        return ResponseEntity.ok(moderationService.getDeletedComments(pageNo, pageSize));
    }

    // --- Moderation Audit Logs ---

    @Operation(summary = "Get moderation logs", description = "Retrieve audit trail of all admin bans and deletions, latest first.")
    @GetMapping("/moderation-logs")
    public ResponseEntity<List<ModerationLogResponse>> getModerationLogs() {
        return ResponseEntity.ok(moderationService.getModerationLogs());
    }

    // --- Reports Management ---

    @Operation(summary = "Get all unresolved reports", description = "Retrieve a flat list of all unresolved reports sorted by latest first")
    @GetMapping("/reports")
    public ResponseEntity<List<ReportResponse>> getAllUnresolvedReports() {
        return ResponseEntity.ok(reportService.getAllUnresolvedReports());
    }

    @Operation(summary = "Get reported users summary", description = "Get each reported user with count and latest report timestamp. Filter with resolved=true/false, or omit for all.")
    @GetMapping("/reports/users")
    public ResponseEntity<List<ReportSummaryResponse>> getUserReportSummaries(
            @RequestParam(value = "resolved", required = false) Boolean resolved) {
        return ResponseEntity.ok(reportService.getUserReportSummaries(resolved));
    }

    @Operation(summary = "Get reported posts summary", description = "Get each reported post with count and latest report timestamp. Filter with resolved=true/false, or omit for all.")
    @GetMapping("/reports/posts")
    public ResponseEntity<List<ReportSummaryResponse>> getPostReportSummaries(
            @RequestParam(value = "resolved", required = false) Boolean resolved) {
        return ResponseEntity.ok(reportService.getPostReportSummaries(resolved));
    }

    @Operation(summary = "Get reported comments summary", description = "Get each reported comment with count and latest report timestamp. Filter with resolved=true/false, or omit for all.")
    @GetMapping("/reports/comments")
    public ResponseEntity<List<ReportSummaryResponse>> getCommentReportSummaries(
            @RequestParam(value = "resolved", required = false) Boolean resolved) {
        return ResponseEntity.ok(reportService.getCommentReportSummaries(resolved));
    }

    @Operation(summary = "Get reports for a user", description = "Get all unresolved reports filed against a specific user")
    @GetMapping("/reports/users/{userId}")
    public ResponseEntity<List<ReportResponse>> getReportsForUser(@PathVariable Long userId) {
        return ResponseEntity.ok(reportService.getReportsForUser(userId));
    }

    @Operation(summary = "Get reports for a post", description = "Get all unresolved reports filed against a specific post")
    @GetMapping("/reports/posts/{postId}")
    public ResponseEntity<List<ReportResponse>> getReportsForPost(@PathVariable Long postId) {
        return ResponseEntity.ok(reportService.getReportsForPost(postId));
    }

    @Operation(summary = "Get reports for a comment", description = "Get all unresolved reports filed against a specific comment")
    @GetMapping("/reports/comments/{commentId}")
    public ResponseEntity<List<ReportResponse>> getReportsForComment(@PathVariable Long commentId) {
        return ResponseEntity.ok(reportService.getReportsForComment(commentId));
    }

    @Operation(summary = "Resolve a single report", description = "Mark a specific report as resolved")
    @PatchMapping("/reports/{reportId}/resolve")
    public ResponseEntity<String> resolveReport(@PathVariable Long reportId) {
        return ResponseEntity.ok(reportService.resolveReport(reportId));
    }

    @Operation(summary = "Resolve all reports for a user", description = "Mark all unresolved reports for a user as resolved")
    @PatchMapping("/reports/users/{userId}/resolve")
    public ResponseEntity<String> resolveAllReportsForUser(@PathVariable Long userId) {
        return ResponseEntity.ok(reportService.resolveAllReportsForUser(userId));
    }

    @Operation(summary = "Resolve all reports for a post", description = "Mark all unresolved reports for a post as resolved")
    @PatchMapping("/reports/posts/{postId}/resolve")
    public ResponseEntity<String> resolveAllReportsForPost(@PathVariable Long postId) {
        return ResponseEntity.ok(reportService.resolveAllReportsForPost(postId));
    }

    @Operation(summary = "Resolve all reports for a comment", description = "Mark all unresolved reports for a comment as resolved")
    @PatchMapping("/reports/comments/{commentId}/resolve")
    public ResponseEntity<String> resolveAllReportsForComment(@PathVariable Long commentId) {
        return ResponseEntity.ok(reportService.resolveAllReportsForComment(commentId));
    }

    // --- Appeals Management ---

    @Operation(summary = "Get pending appeals", description = "List all pending appeals sorted by latest first.")
    @GetMapping("/appeals")
    public ResponseEntity<List<AppealResponse>> getPendingAppeals() {
        return ResponseEntity.ok(appealService.getPendingAppeals());
    }

    @Operation(summary = "Get resolved appeals", description = "List all reviewed appeals (approved or rejected) sorted by latest reviewed first.")
    @GetMapping("/appeals/resolved")
    public ResponseEntity<List<AppealResponse>> getResolvedAppeals() {
        return ResponseEntity.ok(appealService.getResolvedAppeals());
    }

    @Operation(summary = "Get all appeals", description = "List all appeals regardless of status sorted by latest first.")
    @GetMapping("/appeals/all")
    public ResponseEntity<List<AppealResponse>> getAllAppeals() {
        return ResponseEntity.ok(appealService.getAllAppeals());
    }

    @Operation(summary = "Review an appeal", description = "Approve or reject an appeal. Approving automatically unbans the user or restores the post/comment.")
    @PatchMapping("/appeals/{appealId}/review")
    public ResponseEntity<AppealResponse> reviewAppeal(
            @PathVariable Long appealId,
            @Valid @RequestBody AppealReviewRequest request) {
        return ResponseEntity.ok(appealService.reviewAppeal(appealId, request));
    }
}
