package com.yearis.blog_application.service;

import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.payload.request.ModerationActionRequest;
import com.yearis.blog_application.payload.response.AdminStatsResponse;
import com.yearis.blog_application.payload.response.CommentResponse;
import com.yearis.blog_application.payload.response.ModerationLogResponse;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.payload.response.UserProfileResponse;

import java.util.List;

public interface ModerationService {

    AdminStatsResponse getAdminStats();

    List<PostResponse> getDeletedPosts(int pageNo, int pageSize);

    List<CommentResponse> getDeletedComments(int pageNo, int pageSize);

    List<UserProfileResponse> getBannedUsers();

    List<UserProfileResponse> getDeletedUsers();

    void logAction(ModerationActionType actionType, ModerationActionRequest request,
                   Long targetUserId, Long targetPostId, Long targetCommentId);

    List<ModerationLogResponse> getModerationLogs();
}
