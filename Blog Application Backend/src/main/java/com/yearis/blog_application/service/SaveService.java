package com.yearis.blog_application.service;

public interface SaveService {

    void toggleSavePost(Long postId);

    void toggleSaveComment(Long postId, Long commentId);

}
