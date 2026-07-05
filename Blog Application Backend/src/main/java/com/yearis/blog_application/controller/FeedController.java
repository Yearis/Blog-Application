package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.service.PostService;
import com.yearis.blog_application.service.RecommendationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Feed Rest API Endpoints", description = "Operations related to generating global and personalized user feeds")
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/feed")
public class FeedController {

    private final PostService postService;
    private final RecommendationService recommendationService;

    @Operation(summary = "Get global discovery feed", description = "Get chronological list of all public posts across the platform")
    @GetMapping("/global")
    public ResponseEntity<List<PostResponse>> globalFeed(
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<PostResponse> posts = postService.getGlobalFeed(pageNo, pageSize);
        return new ResponseEntity<>(posts, HttpStatus.OK);
    }

    @Operation(summary = "Get personal follower feed", description = "Get chronological list of posts from creators the logged-in user follows (excluding muted users)")
    @GetMapping("/personal")
    public ResponseEntity<List<PostResponse>> personalFeed(
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<PostResponse> posts = postService.getPersonalFeed(pageNo, pageSize);
        return new ResponseEntity<>(posts, HttpStatus.OK);
    }

    @Operation(summary = "Get AI-powered recommendations feed", description = "Get posts recommended for the user")
    @GetMapping("/recommendations")
    public ResponseEntity<List<PostResponse>> recommendationFeed(
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {
        List<PostResponse> posts = recommendationService.getRecommendationFeed(pageNo, pageSize);
        return new ResponseEntity<>(posts, HttpStatus.OK);
    }
}
