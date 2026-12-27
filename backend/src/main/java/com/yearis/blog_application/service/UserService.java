package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.PasswordChangeRequest;
import com.yearis.blog_application.payload.request.RoleUpdateRequest;
import com.yearis.blog_application.payload.request.UserUpdateRequest;
import com.yearis.blog_application.payload.response.CurrentUserResponse;
import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.payload.response.UserUpdateResponse;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

public interface UserService {

    UserUpdateResponse updateUserProfile(UserUpdateRequest userUpdateRequest);

    void requestEmailChange(com.yearis.blog_application.payload.request.EmailUpdateRequest emailUpdateRequest);

    String verifyEmail(com.yearis.blog_application.payload.request.VerificationRequest verificationRequest);

    String updatePassword(PasswordChangeRequest passwordChangeRequest);

    List<UserProfileResponse> searchUsers(String username);

    UserProfileResponse getPublicProfile(Long id);

    void deleteCurrentUserAccount();

    void banUser(Long id);

    void unbanUser(Long id);

    void restoreUser(Long id);

    String updateUserRole(RoleUpdateRequest request);

    CurrentUserResponse getCurrentUser();

    void togglePostsVisibility();

    void toggleCommentsVisibility();

    CurrentUserResponse uploadAvatar(MultipartFile file);

    void deleteAvatar();
}
