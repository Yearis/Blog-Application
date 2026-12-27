package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.response.ReportResponse;
import com.yearis.blog_application.payload.response.ReportSummaryResponse;
import com.yearis.blog_application.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@Tag(name = "Admin Report Rest API Endpoints", description = "Admin dashboard APIs for viewing and resolving reports")
@RestController
@RequestMapping("/api/admin/reports")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminReportController {

    private final ReportService reportService;

    @Operation(summary = "Get all unresolved reports", description = "Retrieve a flat list of all unresolved reports sorted by latest first")
    @GetMapping
    public ResponseEntity<List<ReportResponse>> getAllUnresolvedReports() {
        return ResponseEntity.ok(reportService.getAllUnresolvedReports());
    }

    // --- Grouped summaries (count + latest report per target) ---

    @Operation(summary = "Get reported users summary", description = "Get each user with unresolved reports, report count, and latest report timestamp")
    @GetMapping("/users")
    public ResponseEntity<List<ReportSummaryResponse>> getUnresolvedUserReportSummaries() {
        return ResponseEntity.ok(reportService.getUnresolvedUserReportSummaries());
    }

    @Operation(summary = "Get reported posts summary", description = "Get each post with unresolved reports, report count, and latest report timestamp")
    @GetMapping("/posts")
    public ResponseEntity<List<ReportSummaryResponse>> getUnresolvedPostReportSummaries() {
        return ResponseEntity.ok(reportService.getUnresolvedPostReportSummaries());
    }

    @Operation(summary = "Get reported comments summary", description = "Get each comment with unresolved reports, report count, and latest report timestamp")
    @GetMapping("/comments")
    public ResponseEntity<List<ReportSummaryResponse>> getUnresolvedCommentReportSummaries() {
        return ResponseEntity.ok(reportService.getUnresolvedCommentReportSummaries());
    }

    // --- Individual reports for a specific target ---

    @Operation(summary = "Get reports for a user", description = "Get all unresolved reports filed against a specific user")
    @GetMapping("/users/{userId}")
    public ResponseEntity<List<ReportResponse>> getReportsForUser(@PathVariable Long userId) {
        return ResponseEntity.ok(reportService.getReportsForUser(userId));
    }

    @Operation(summary = "Get reports for a post", description = "Get all unresolved reports filed against a specific post")
    @GetMapping("/posts/{postId}")
    public ResponseEntity<List<ReportResponse>> getReportsForPost(@PathVariable Long postId) {
        return ResponseEntity.ok(reportService.getReportsForPost(postId));
    }

    @Operation(summary = "Get reports for a comment", description = "Get all unresolved reports filed against a specific comment")
    @GetMapping("/comments/{commentId}")
    public ResponseEntity<List<ReportResponse>> getReportsForComment(@PathVariable Long commentId) {
        return ResponseEntity.ok(reportService.getReportsForComment(commentId));
    }

    // --- Resolve endpoints ---

    @Operation(summary = "Resolve a single report", description = "Mark a specific report as resolved")
    @PatchMapping("/{reportId}/resolve")
    public ResponseEntity<String> resolveReport(@PathVariable Long reportId) {
        return ResponseEntity.ok(reportService.resolveReport(reportId));
    }

    @Operation(summary = "Resolve all reports for a user", description = "Mark all unresolved reports for a user as resolved")
    @PatchMapping("/users/{userId}/resolve")
    public ResponseEntity<String> resolveAllReportsForUser(@PathVariable Long userId) {
        return ResponseEntity.ok(reportService.resolveAllReportsForUser(userId));
    }

    @Operation(summary = "Resolve all reports for a post", description = "Mark all unresolved reports for a post as resolved")
    @PatchMapping("/posts/{postId}/resolve")
    public ResponseEntity<String> resolveAllReportsForPost(@PathVariable Long postId) {
        return ResponseEntity.ok(reportService.resolveAllReportsForPost(postId));
    }

    @Operation(summary = "Resolve all reports for a comment", description = "Mark all unresolved reports for a comment as resolved")
    @PatchMapping("/comments/{commentId}/resolve")
    public ResponseEntity<String> resolveAllReportsForComment(@PathVariable Long commentId) {
        return ResponseEntity.ok(reportService.resolveAllReportsForComment(commentId));
    }
}
