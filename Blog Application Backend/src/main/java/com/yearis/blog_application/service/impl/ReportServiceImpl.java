package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.*;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.payload.request.CreateReportRequest;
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
    public String reportUser(Long userId, CreateReportRequest request) {
        User reporter = currentUser();
        User reportedUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Report report = Report.builder()
                .reporter(reporter)
                .reportedUser(reportedUser)
                .criteria(request.getCriteria())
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
                .build();

        Report savedReport = reportRepository.save(report);
        notifyAdmins(reporter, savedReport);
        return "Comment reported successfully. Administrators have been notified.";
    }

    private void notifyAdmins(User reporter, Report report) {
        List<User> admins = userRepository.findByRoleName("ROLE_ADMIN");

        for (User admin : admins) {
            notificationService.createNotification(
                reporter.getId(),
                admin.getId(),
                report.getId(),
                NotificationType.REPORT
            );
        }
    }
}
