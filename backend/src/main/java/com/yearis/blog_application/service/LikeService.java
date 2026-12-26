package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.response.LikeResponse;

public interface LikeService {

    LikeResponse toggleLikePost(Long postId);

    LikeResponse toggleLikeComment(Long postId, Long commentId);
}
