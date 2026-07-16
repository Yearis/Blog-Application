package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.request.CreateReportRequest;
import com.yearis.blog_application.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RequiredArgsConstructor
@Tag(name = "Report Rest API Endpoints", description = "Operations related to reporting content")
@RestController
@RequestMapping("/api")
public class ReportController {

    private final ReportService reportService;

    // Report a user
    @Operation(summary = "Report a User", description = "File a report against a user account for spam, harassment, hate speech, etc. and notify administrators.")
    @PostMapping("/users/{userId}/report")
    public ResponseEntity<String> reportUser(
            @PathVariable Long userId,
            @Valid @RequestBody CreateReportRequest request) {

        String response = reportService.reportUser(userId, request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // Report a post
    @Operation(summary = "Report a Post", description = "File a report against a post for spam, harassment, hate speech, etc. and notify administrators.")
    @PostMapping("/posts/{postId}/report")
    public ResponseEntity<String> reportPost(
            @PathVariable Long postId,
            @Valid @RequestBody CreateReportRequest request) {

        String response = reportService.reportPost(postId, request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // Report a comment
    @Operation(summary = "Report a Comment", description = "File a report against a comment for spam, harassment, hate speech, etc. and notify administrators.")
    @PostMapping("/posts/{postId}/comments/{commentId}/report")
    public ResponseEntity<String> reportComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @Valid @RequestBody CreateReportRequest request) {

        String response = reportService.reportComment(postId, commentId, request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }
}
