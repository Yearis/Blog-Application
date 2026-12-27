package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Appeal;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.AppealStatus;
import com.yearis.blog_application.enums.AppealTargetType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.payload.request.AppealRequest;
import com.yearis.blog_application.payload.request.AppealReviewRequest;
import com.yearis.blog_application.payload.request.ContentAppealRequest;
import com.yearis.blog_application.payload.response.AppealResponse;
import com.yearis.blog_application.repository.AppealRepository;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.AppealService;
import com.yearis.blog_application.service.CommentService;
import com.yearis.blog_application.service.PostService;
import com.yearis.blog_application.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AppealServiceImpl implements AppealService {

    private final AppealRepository appealRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final UserService userService;
    private final PostService postService;
    private final CommentService commentService;

    private User currentUser() {
        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();
        
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    private AppealResponse mapToResponse(Appeal appeal) {
        return new AppealResponse(
                appeal.getId(),
                appeal.getUser().getId(),
                appeal.getUser().getUsername(),
                appeal.getTargetType(),
                appeal.getTargetId(),
                appeal.getReason(),
                appeal.getStatus(),
                appeal.getAdminResponse(),
                appeal.getReviewedBy() != null ? appeal.getReviewedBy().getId() : null,
                appeal.getReviewedBy() != null ? appeal.getReviewedBy().getUsername() : null,
                appeal.getCreatedDate(),
                appeal.getReviewedDate()
        );
    }

    @Override
    @Transactional
    public AppealResponse createAppeal(AppealRequest request) {
        User user = currentUser();

        Appeal appeal = Appeal.builder()
                .user(user)
                .targetType(request.getTargetType())
                .targetId(request.getTargetId())
                .reason(request.getReason())
                .status(AppealStatus.PENDING)
                .build();

        return mapToResponse(appealRepository.save(appeal));
    }

    @Override
    @Transactional
    public AppealResponse appealPost(Long postId, ContentAppealRequest request) {
        User user = currentUser();

        postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        Appeal appeal = Appeal.builder()
                .user(user)
                .targetType(AppealTargetType.POST)
                .targetId(postId)
                .reason(request.getReason())
                .status(AppealStatus.PENDING)
                .build();

        return mapToResponse(appealRepository.save(appeal));
    }

    @Override
    @Transactional
    public AppealResponse appealComment(Long commentId, ContentAppealRequest request) {
        User user = currentUser();

        commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));

        Appeal appeal = Appeal.builder()
                .user(user)
                .targetType(AppealTargetType.COMMENT)
                .targetId(commentId)
                .reason(request.getReason())
                .status(AppealStatus.PENDING)
                .build();

        return mapToResponse(appealRepository.save(appeal));
    }

    @Override
    public List<AppealResponse> getMyAppeals() {
        User user = currentUser();
        
        return appealRepository.findByUserIdOrderByCreatedDateDesc(user.getId()).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<AppealResponse> getPendingAppeals() {
        return appealRepository.findByStatusOrderByCreatedDateDesc(AppealStatus.PENDING).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<AppealResponse> getResolvedAppeals() {
        return appealRepository.findByStatusNotOrderByReviewedDateDesc(AppealStatus.PENDING).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<AppealResponse> getAllAppeals() {
        return appealRepository.findAllByOrderByCreatedDateDesc().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional
    public AppealResponse reviewAppeal(Long appealId, AppealReviewRequest request) {
        if (request.getStatus() == AppealStatus.PENDING) {
            throw new BadRequestException("Review status must be APPROVED or REJECTED");
        }

        Appeal appeal = appealRepository.findById(appealId)
                .orElseThrow(() -> new ResourceNotFoundException("Appeal", "id", appealId));

        if (appeal.getStatus() != AppealStatus.PENDING) {
            throw new BadRequestException("Appeal has already been reviewed");
        }

        User admin = currentUser();
        appeal.setStatus(request.getStatus());
        appeal.setAdminResponse(request.getAdminResponse());
        appeal.setReviewedBy(admin);
        appeal.setReviewedDate(LocalDateTime.now());

        if (request.getStatus() == AppealStatus.APPROVED) {
            switch (appeal.getTargetType()) {
                case USER_BAN -> userService.unbanUser(appeal.getTargetId());
                case POST -> postService.restorePost(appeal.getTargetId());
                case COMMENT -> commentService.restoreComment(appeal.getTargetId());
            }
        }

        return mapToResponse(appealRepository.save(appeal));
    }
}
