package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.response.UserProfileResponse;

import java.util.List;

public interface FollowService {

    void toggleFollow(Long userId);

    void toggleMute(Long userId);

    List<UserProfileResponse> getFollowers(Long userId, int pageNo, int pageSize);

    List<UserProfileResponse> getFollowing(Long userId, int pageNo, int pageSize);

    long countFollowersById(Long userId);

    long countFollowingById(Long userId);
}
