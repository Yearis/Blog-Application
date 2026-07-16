package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.CreateReportRequest;

public interface ReportService {

    String reportUser(Long userId, CreateReportRequest request);

    String reportPost(Long postId, CreateReportRequest request);

    String reportComment(Long postId, Long commentId, CreateReportRequest request);
}
