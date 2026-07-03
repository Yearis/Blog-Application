package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.service.FollowService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@Tag(name = "Follow Rest API Endpoints", description = "Operations related to following and unfollowing users")
@RestController
@RequestMapping("/api/users")
public class FollowController {

    private final FollowService followService;

    @Operation(summary = "Toggle Follow/Unfollow User", description = "Follow or unfollow another user")
    @PostMapping("/{userId}/follow")
    public ResponseEntity<String> toggleFollow(
            @Parameter(description = "ID of the user to follow/unfollow") @PathVariable Long userId) {
        
        followService.toggleFollow(userId);
        return new ResponseEntity<>("Success", HttpStatus.OK);
    }
    @Operation(summary = "Toggle Mute/Unmute User", description = "Mute or unmute notifications and posts from another user you follow")
    @PatchMapping("/{userId}/mute")
    public ResponseEntity<String> toggleMute(
            @Parameter(description = "ID of the user to mute/unmute") @PathVariable Long userId) {
        
        followService.toggleMute(userId);
        return new ResponseEntity<>("Success", HttpStatus.OK);
    }

    @Operation(summary = "Get followers of a user", description = "Retrieve a list of users following this user")
    @GetMapping("/{userId}/followers")
    public ResponseEntity<List<UserProfileResponse>> getFollowers(
            @Parameter(description = "ID of the user") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {
        
        List<UserProfileResponse> followers = followService.getFollowers(userId, pageNo, pageSize);
        return new ResponseEntity<>(followers, HttpStatus.OK);
    }

    @Operation(summary = "Get users being followed by a user", description = "Retrieve a list of users followed by this user")
    @GetMapping("/{userId}/following")
    public ResponseEntity<List<UserProfileResponse>> getFollowing(
            @Parameter(description = "ID of the user") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {
        
        List<UserProfileResponse> following = followService.getFollowing(userId, pageNo, pageSize);
        return new ResponseEntity<>(following, HttpStatus.OK);
    }

    @Operation(summary = "Get followers count", description = "Get the total count of followers for a user")
    @GetMapping("/{userId}/followers/count")
    public ResponseEntity<Long> countFollowers(
            @Parameter(description = "ID of the user") @PathVariable Long userId) {
        
        long count = followService.countFollowersById(userId);
        return new ResponseEntity<>(count, HttpStatus.OK);
    }

    @Operation(summary = "Get following count", description = "Get the total count of users followed by a user")
    @GetMapping("/{userId}/following/count")
    public ResponseEntity<Long> countFollowing(
            @Parameter(description = "ID of the user") @PathVariable Long userId) {
        
        long count = followService.countFollowingById(userId);
        return new ResponseEntity<>(count, HttpStatus.OK);
    }
}
