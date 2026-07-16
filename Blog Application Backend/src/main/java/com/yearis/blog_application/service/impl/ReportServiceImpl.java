package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.*;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.payload.request.ReportRequest;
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

    @Override
    @Transactional
    public String fileReport(ReportRequest request) {

        if ((request.getReportedUserId() == null || request.getReportedUserId() <= 0) &&
            (request.getReportedPostId() == null || request.getReportedPostId() <= 0) &&
            (request.getReportedCommentId() == null || request.getReportedCommentId() <= 0)) {
            
            throw new BadRequestException("Must provide at least one target to report: a User, a Post, or a Comment.");
        }

        User reporter = currentUser();
        Report.ReportBuilder reportBuilder = Report.builder()
                .reporter(reporter)
                .criteria(request.getCriteria());

        if (request.getReportedUserId() != null && request.getReportedUserId() > 0) {

            User reportedUser = userRepository.findById(request.getReportedUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getReportedUserId()));

            reportBuilder.reportedUser(reportedUser);
        }
        
        if (request.getReportedPostId() != null && request.getReportedPostId() > 0) {

            Post reportedPost = postRepository.findById(request.getReportedPostId())
                    .orElseThrow(() -> new ResourceNotFoundException("Post", "id", request.getReportedPostId()));

            reportBuilder.reportedPost(reportedPost);
        }
        
        if (request.getReportedCommentId() != null && request.getReportedCommentId() > 0) {

            Comment reportedComment = commentRepository.findById(request.getReportedCommentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", request.getReportedCommentId()));

            reportBuilder.reportedComment(reportedComment);
        }

        Report report = reportRepository.save(reportBuilder.build());

        // Notify all admins
        List<User> admins = userRepository.findByRoleName("ROLE_ADMIN");
        for (User admin : admins) {
            notificationService.createNotification(
                    reporter.getId(),
                    admin.getId(),
                    report.getId(),
                    NotificationType.REPORT
            );
        }

        return "Report submitted successfully. Administrators have been notified.";
    }
}
