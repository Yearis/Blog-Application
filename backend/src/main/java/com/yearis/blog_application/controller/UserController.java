package com.yearis.blog_application.controller;

import com.yearis.blog_application.payload.request.EmailUpdateRequest;
import com.yearis.blog_application.payload.request.VerificationRequest;
import com.yearis.blog_application.payload.request.PasswordChangeRequest;
import com.yearis.blog_application.payload.request.UserUpdateRequest;
import com.yearis.blog_application.payload.response.*;
import com.yearis.blog_application.service.CommentService;
import com.yearis.blog_application.service.PostService;
import com.yearis.blog_application.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RequiredArgsConstructor
@Tag(name = "User Rest API Endpoints", description = "Operations related to user")
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final PostService postService;
    private final CommentService commentService;

    /// --- CRUD Operations ---

    /// R: Read

    // get current user
    @Operation(summary = "Get current user", description = "Get the profile and roles of the currently authenticated user")
    @GetMapping("/me")
    public ResponseEntity<CurrentUserResponse> getCurrentUser() {

        CurrentUserResponse response = userService.getCurrentUser();

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    /// U: Update

    // update user profile
    @Operation(summary = "Update user profile", description = "Update either username/about or both of current user")
    @PatchMapping("/profile")
    public ResponseEntity<UserUpdateResponse> updateUserProfile(
            @Valid @RequestBody UserUpdateRequest userUpdateRequest) {

        UserUpdateResponse response = userService.updateUserProfile(userUpdateRequest);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    // delete user profile
    @Operation(summary = "Delete user account", description = "Soft delete current user's profile and invalidate active sessions")
    @DeleteMapping("/profile")
    public ResponseEntity<String> deleteProfile() {
        userService.deleteCurrentUserAccount();
        return new ResponseEntity<>("Your account has been deleted successfully.", HttpStatus.OK);
    }

    // request email change
    @Operation(summary = "Request email change", description = "Initiates email change process by sending an OTP to the new email address.")
    @PostMapping("/email/change")
    public ResponseEntity<String> requestEmailChange(
            @Valid @RequestBody EmailUpdateRequest emailUpdateRequest) {
        
        userService.requestEmailChange(emailUpdateRequest);

        return new ResponseEntity<>("Verification OTP has been sent to your new email address.", HttpStatus.OK);
    }

    // verify email change
    @Operation(summary = "Verify email change", description = "Verifies the OTP sent to the new email address and updates user profile.")
    @PostMapping("/email/change/verify")
    public ResponseEntity<String> verifyEmail(
            @Valid @RequestBody VerificationRequest verificationRequest) {

        String response = userService.verifyEmail(verificationRequest);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    // update password
    @Operation(summary = "Update password", description = "Update password of an existing user")
    @PutMapping("/password")
    public ResponseEntity<String> updatePassword(
            @Valid @RequestBody PasswordChangeRequest passwordChangeRequest) {

        String response = userService.updatePassword(passwordChangeRequest);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    /// --- Custom Methods ---

    // to search for a user. (Public)
    @Operation(summary = "Search users", description = "Search for users by username.")
    @GetMapping("/search")
    public ResponseEntity<List<UserProfileResponse>> searchUsers(
            @Parameter(description = "The username to search for") @RequestParam("username") String username) {

        // logic to search users
        List<UserProfileResponse> result = userService.searchUsers(username);

        return new ResponseEntity<>(result, HttpStatus.OK);
    }

    // to show the posts created by a user. (Public)
    @Operation(summary = "Get posts by user", description = "Get all the posts created by user. This is a public api anyone can use to see a users created posts")
    @GetMapping("/{userId}/posts")
    public ResponseEntity<List<PostResponse>> findPostsCreatedByUser(
            @Parameter(description = "Id of the user whose post we want to view") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<PostResponse> posts = postService.findPostByUserId(userId, pageNo, pageSize);

        return new ResponseEntity<>(posts, HttpStatus.OK);
    }

    // to get the profile of a user. (Public)
    @Operation(summary = "Get User Profile", description = "Get the public profile (Username, About, Join Date) of any user by ID")
    @GetMapping("/{id}")
    public ResponseEntity<UserProfileResponse> getUserProfile(
            @Parameter(description = "ID of the user to fetch") @PathVariable Long id) {

        UserProfileResponse profile = userService.getPublicProfile(id);

        return new ResponseEntity<>(profile, HttpStatus.OK);
    }

    // to get the comments created by user. (Private)
    @Operation(summary = "Get comments by user", description = "Get all the comments created by user. This is a private api only for the current user to see his created comments")
    @GetMapping("/{userId}/comments")
    public ResponseEntity<List<CommentResponse>> findCommentsCreatedByUser(
            @Parameter(description = "Id of the user who created comments") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<CommentResponse> comments = commentService.getCommentsByUserId(userId, pageNo, pageSize);

        return new ResponseEntity<>(comments, HttpStatus.OK);
    }

    // to get the posts liked by user. (Private)
    @Operation(summary = "Get posts liked by user", description = "Get all the posts liked by user. This is a private api only for the current user to see his liked posts")
    @GetMapping("/{userId}/liked-posts")
    public ResponseEntity<List<PostResponse>> findLikedPostsByUser(
            @Parameter(description = "Id of the user who liked posts") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<PostResponse> posts = postService.findLikedPostsByUserId(userId, pageNo, pageSize);

        return new ResponseEntity<>(posts, HttpStatus.OK);
    }

    // to get the comments liked by user. (Private)
    @Operation(summary = "Get comments liked by user", description = "Get all the comments liked by user. This is a private api only for the current user to see his liked comments")
    @GetMapping("/{userId}/liked-comments")
    public ResponseEntity<List<CommentResponse>> findLikedCommentsByUser(
            @Parameter(description = "Id of the user who liked comments") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<CommentResponse> posts = commentService.findLikedCommentsByUserId(userId, pageNo, pageSize);

        return new ResponseEntity<>(posts, HttpStatus.OK);
     }

    // to get the posts saved by user. (Private)
    @Operation(summary = "Get posts saved by user", description = "Get all the posts saved by user. This is a private api only for the current user to see his saved posts")
    @GetMapping("/{userId}/saved-posts")
    public ResponseEntity<List<PostResponse>> findSavedPostsByUser(
            @Parameter(description = "Id of the user who saved posts") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<PostResponse> posts = postService.findSavedPostsByUserId(userId, pageNo, pageSize);

        return new ResponseEntity<>(posts, HttpStatus.OK);
    }

    // to get the comments saved by user. (Private)
    @Operation(summary = "Get comments saved by user", description = "Get all the comments saved by user. This is a private api only for the current user to see his saved comments")
    @GetMapping("/{userId}/saved-comments")
    public ResponseEntity<List<CommentResponse>> findSavedCommentsByUser(
            @Parameter(description = "Id of the user who saved comments") @PathVariable Long userId,
            @RequestParam(value = "pageNo", defaultValue = "0", required = false) int pageNo,
            @RequestParam(value = "pageSize", defaultValue = "10", required = false) int pageSize) {

        List<CommentResponse> comments = commentService.findSavedCommentsByUserId(userId, pageNo, pageSize);

        return new ResponseEntity<>(comments, HttpStatus.OK);
    }

    @Operation(summary = "Toggle posts visibility", description = "Hide or show the current user's posts on their profile")
    @PatchMapping("/visibility/posts")
    public ResponseEntity<String> togglePostsVisibility() {

        userService.togglePostsVisibility();

        return new ResponseEntity<>("Success", HttpStatus.OK);
    }

    @Operation(summary = "Toggle comments visibility", description = "Hide or show the current user's comments on their profile")
    @PatchMapping("/visibility/comments")
    public ResponseEntity<String> toggleCommentsVisibility() {

        userService.toggleCommentsVisibility();

        return new ResponseEntity<>("Success", HttpStatus.OK);
    }

    @Operation(summary = "Upload profile picture", description = "Upload or replace the current user's avatar image (JPEG, PNG, or WebP, max 5 MB)")
    @PostMapping(value = "/profile/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CurrentUserResponse> uploadAvatar(@RequestParam("file") MultipartFile file) {

        CurrentUserResponse response = userService.uploadAvatar(file);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @Operation(summary = "Delete profile picture", description = "Remove the current user's avatar image and revert to default")
    @DeleteMapping("/profile/avatar")
    public ResponseEntity<String> deleteAvatar() {

        userService.deleteAvatar();

        return new ResponseEntity<>("Avatar removed successfully", HttpStatus.OK);
    }
}
