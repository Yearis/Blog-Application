package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.response.PostResponse;

import java.util.List;

public interface HistoryService {

    void createHistory(Long postId);

    List<PostResponse> getUserHistory();

    List<Long> getRecentlyViewedPostIds();
}
