package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.request.AppealRequest;
import com.yearis.blog_application.payload.request.ContentAppealRequest;
import com.yearis.blog_application.payload.response.AppealResponse;
import com.yearis.blog_application.service.AppealService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@Tag(name = "Appeal Rest API Endpoints", description = "Operations for users to appeal moderation actions")
@RestController
@RequestMapping("/api/appeals")
public class AppealController {

    private final AppealService appealService;

    @Operation(summary = "Submit an appeal", description = "Appeal a moderation action (e.g., user ban).")
    @PostMapping
    public ResponseEntity<AppealResponse> createAppeal(@Valid @RequestBody AppealRequest request) {
        return new ResponseEntity<>(appealService.createAppeal(request), HttpStatus.CREATED);
    }

    @Operation(summary = "Appeal a deleted post", description = "Submit an appeal for a specific post removed by a moderator.")
    @PostMapping("/posts/{postId}")
    public ResponseEntity<AppealResponse> appealPost(
            @PathVariable Long postId,
            @Valid @RequestBody ContentAppealRequest request) {
        return new ResponseEntity<>(appealService.appealPost(postId, request), HttpStatus.CREATED);
    }

    @Operation(summary = "Appeal a deleted comment", description = "Submit an appeal for a specific comment removed by a moderator.")
    @PostMapping("/comments/{commentId}")
    public ResponseEntity<AppealResponse> appealComment(
            @PathVariable Long commentId,
            @Valid @RequestBody ContentAppealRequest request) {
        return new ResponseEntity<>(appealService.appealComment(commentId, request), HttpStatus.CREATED);
    }

    @Operation(summary = "Get my appeals", description = "View all appeals submitted by the current user and their admin responses (id any).")
    @GetMapping("/me")
    public ResponseEntity<List<AppealResponse>> getMyAppeals() {
        return ResponseEntity.ok(appealService.getMyAppeals());
    }
}
