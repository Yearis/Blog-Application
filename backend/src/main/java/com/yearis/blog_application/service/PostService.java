package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.PostRequest;
import com.yearis.blog_application.payload.request.PostUpdateRequest;
import com.yearis.blog_application.payload.response.PostResponse;

import java.util.List;

public interface PostService {

    /// --- CRUD Operations ---

    /// C: Create/Save
    PostResponse createPost(PostRequest postRequest);

    /// R: Read/Find/Get
    PostResponse findPostById(Long id);

    List<PostResponse> findPostByTitle(String title, int pageNo, int pageSize);

    /// U: Update
    PostResponse updatePost(PostUpdateRequest postUpdateRequest, Long id);

    /// D: Delete
    void deletePost(Long id);

    /// --- Custom Method ---

    // we need all the posts created by our user
    List<PostResponse> findPostByUserId(Long userId, int pageNo, int pageSize);

    // we need all the posts liked by our user
    List<PostResponse> findLikedPostsByUserId(Long userId, int pageNo, int pageSize);

    List<PostResponse> findSavedPostsByUserId(Long userId, int pageNo, int pageSize);

    // feed when user makes a new account w/o following anyone
    List<PostResponse> getGlobalFeed(int pageNo, int pageSize);

    // feed related to the users that current user is following
    List<PostResponse> getPersonalFeed(int pageNo, int pageSize);

    void restorePost(Long id);
}
