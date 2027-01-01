package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.*;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.payload.request.CreateReportRequest;
import com.yearis.blog_application.payload.response.ReportResponse;
import com.yearis.blog_application.payload.response.ReportSummaryResponse;
import com.yearis.blog_application.repository.*;
import com.yearis.blog_application.service.NotificationService;
import com.yearis.blog_application.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final NotificationService notificationService;

    private User currentUser() {
        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    private ReportResponse mapToResponse(Report report) {
        return new ReportResponse(
                report.getId(),
                report.getCriteria(),
                report.getDescription(),
                report.isResolved(),
                report.getCreatedDate(),
                report.getReporter().getId(),
                report.getReporter().getUsername(),
                report.getReportedUser() != null ? report.getReportedUser().getId() : null,
                report.getReportedPost() != null ? report.getReportedPost().getId() : null,
                report.getReportedComment() != null ? report.getReportedComment().getId() : null
        );
    }

    @Override
    @Transactional
    public String reportUser(Long userId, CreateReportRequest request) {
        User reporter = currentUser();

        if (Objects.equals(reporter.getId(), userId)) {
            throw new BadRequestException("You cannot report your own account");
        }

        User reportedUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Report report = Report.builder()
                .reporter(reporter)
                .reportedUser(reportedUser)
                .criteria(request.getCriteria())
                .description(request.getDescription())
                .build();

        Report savedReport = reportRepository.save(report);
        notifyAdmins(reporter, savedReport);
        return "User reported successfully. Administrators have been notified.";
    }

    @Override
    @Transactional
    public String reportPost(Long postId, CreateReportRequest request) {
        User reporter = currentUser();

        Post reportedPost = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        Report report = Report.builder()
                .reporter(reporter)
                .reportedPost(reportedPost)
                .criteria(request.getCriteria())
                .description(request.getDescription())
                .build();

        Report savedReport = reportRepository.save(report);
        notifyAdmins(reporter, savedReport);
        return "Post reported successfully. Administrators have been notified.";
    }

    @Override
    @Transactional
    public String reportComment(Long postId, Long commentId, CreateReportRequest request) {
        User reporter = currentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        Comment reportedComment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));

        if (!reportedComment.getPost().getId().equals(postId)) {
            throw new BadRequestException("Comment doesn't belong to the post");
        }

        Report report = Report.builder()
                .reporter(reporter)
                .reportedPost(post)
                .reportedComment(reportedComment)
                .criteria(request.getCriteria())
                .description(request.getDescription())
                .build();

        Report savedReport = reportRepository.save(report);
        notifyAdmins(reporter, savedReport);
        return "Comment reported successfully. Administrators have been notified.";
    }

    // --- Admin Dashboard APIs ---

    @Override
    public List<ReportResponse> getAllUnresolvedReports() {

        return reportRepository.findByResolvedFalseOrderByCreatedDateDesc().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<ReportSummaryResponse> getUserReportSummaries(Boolean resolved) {

        return reportRepository.findUserReportSummaries(resolved);
    }

    @Override
    public List<ReportSummaryResponse> getPostReportSummaries(Boolean resolved) {

        return reportRepository.findPostReportSummaries(resolved);
    }

    @Override
    public List<ReportSummaryResponse> getCommentReportSummaries(Boolean resolved) {

        return reportRepository.findCommentReportSummaries(resolved);
    }

    @Override
    public List<ReportResponse> getReportsForUser(Long userId) {

        return reportRepository.findByReportedUserIdAndResolvedFalseOrderByCreatedDateDesc(userId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<ReportResponse> getReportsForPost(Long postId) {

        return reportRepository.findByReportedPostIdAndReportedCommentIsNullAndResolvedFalseOrderByCreatedDateDesc(postId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<ReportResponse> getReportsForComment(Long commentId) {

        return reportRepository.findByReportedCommentIdAndResolvedFalseOrderByCreatedDateDesc(commentId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional
    public String resolveReport(Long reportId) {

        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report", "id", reportId));

        report.setResolved(true);

        reportRepository.save(report);

        return "Report resolved";
    }

    @Override
    @Transactional
    public String resolveAllReportsForUser(Long userId) {

        reportRepository.resolveAllByReportedUserId(userId);

        return "Reports resolved";
    }

    @Override
    @Transactional
    public String resolveAllReportsForPost(Long postId) {

        reportRepository.resolveAllByReportedPostId(postId);

        return "Reports resolved";
    }

    @Override
    @Transactional
    public String resolveAllReportsForComment(Long commentId) {

        reportRepository.resolveAllByReportedCommentId(commentId);

        return "Reports resolved";
    }

    private void notifyAdmins(User reporter, Report report) {
        java.util.Set<Long> notifiedIds = new java.util.HashSet<>();

        List<User> admins = new java.util.ArrayList<>(userRepository.findByRoleName("ROLE_ADMIN"));
        admins.addAll(userRepository.findByRoleName("ROLE_SUPER_ADMIN"));

        for (User admin : admins) {
            if (notifiedIds.add(admin.getId())) {
                notificationService.createNotification(
                        reporter.getId(),
                        admin.getId(),
                        report.getId(),
                        NotificationType.REPORT
                );
            }
        }
    }
}
