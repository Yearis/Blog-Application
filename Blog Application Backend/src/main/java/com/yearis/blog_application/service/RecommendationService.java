package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.response.PostResponse;

import java.util.List;

public interface RecommendationService {

    void savePostVector(Long postId, String text);

    List<Double> getVector(String postTitle);

    void deletePostVector(Long postId);

    List<PostResponse> getRecommendationFeed(int pageNo, int pageSize);
}
