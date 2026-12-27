package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.CreateReportRequest;
import com.yearis.blog_application.payload.response.ReportResponse;
import com.yearis.blog_application.payload.response.ReportSummaryResponse;

import java.util.List;

public interface ReportService {

    String reportUser(Long userId, CreateReportRequest request);

    String reportPost(Long postId, CreateReportRequest request);

    String reportComment(Long postId, Long commentId, CreateReportRequest request);

    // Admin dashboard APIs
    List<ReportResponse> getAllUnresolvedReports();

    List<ReportSummaryResponse> getUnresolvedUserReportSummaries();

    List<ReportSummaryResponse> getUnresolvedPostReportSummaries();

    List<ReportSummaryResponse> getUnresolvedCommentReportSummaries();

    List<ReportResponse> getReportsForUser(Long userId);

    List<ReportResponse> getReportsForPost(Long postId);

    List<ReportResponse> getReportsForComment(Long commentId);

    String resolveReport(Long reportId);

    String resolveAllReportsForUser(Long userId);

    String resolveAllReportsForPost(Long postId);

    String resolveAllReportsForComment(Long commentId);
}
