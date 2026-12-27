package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.ModerationLog;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.mappers.CommentMapper;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.mappers.UserMapper;
import com.yearis.blog_application.payload.request.ModerationActionRequest;
import com.yearis.blog_application.payload.response.*;
import com.yearis.blog_application.repository.*;
import com.yearis.blog_application.service.ModerationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ModerationServiceImpl implements ModerationService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final ReportRepository reportRepository;
    private final FollowRepository followRepository;
    private final ModerationLogRepository moderationLogRepository;
    private final PostMapper postMapper;
    private final CommentMapper commentMapper;
    private final UserMapper userMapper;

    private User currentUser() {
        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();
        
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Override
    public AdminStatsResponse getAdminStats() {

        return new AdminStatsResponse(
                userRepository.count(),
                postRepository.countByIsDeletedFalse(),
                userRepository.countByIsBannedTrue(),
                reportRepository.countByResolvedFalse()
        );
    }

    @Override
    public List<PostResponse> getDeletedPosts(int pageNo, int pageSize) {
        Pageable pageable = PageRequest.of(pageNo, pageSize, Sort.by("createdDate").descending());

        return postRepository.findAdminDeletedPosts(pageable).stream()
                .map(post -> {
                    PostResponse response = postMapper.mapToResponse(post);
                    response.setContent(post.getContent());
                    return response;
                })
                .toList();
    }

    @Override
    public List<CommentResponse> getDeletedComments(int pageNo, int pageSize) {
        Pageable pageable = PageRequest.of(pageNo, pageSize, Sort.by("createdDate").descending());
        return commentRepository.findAdminDeletedComments(pageable).stream()
                .map(comment -> {
                    CommentResponse response = commentMapper.mapToResponse(comment);
                    response.setBody(comment.getBody());
                    return response;
                })
                .toList();
    }

    @Override
    public List<UserProfileResponse> getBannedUsers() {
        return userRepository.findByIsBannedTrue().stream()
                .map(this::toUserProfile)
                .toList();
    }

    @Override
    public List<UserProfileResponse> getDeletedUsers() {
        return userRepository.findByIsDeletedTrue().stream()
                .map(this::toUserProfile)
                .toList();
    }

    private UserProfileResponse toUserProfile(User user) {
        UserProfileResponse response = userMapper.mapToProfileResponse(user);

        response.setFollowersCount(followRepository.countFollowersByUserId(user.getId()));

        response.setFollowingCount(followRepository.countFollowingByUserId(user.getId()));

        return response;
    }

    @Override
    @Transactional
    public void logAction(ModerationActionType actionType, ModerationActionRequest request,
                          Long targetUserId, Long targetPostId, Long targetCommentId) {
        if (request == null) {
            return;
        }

        User admin = currentUser();

        ModerationLog log = ModerationLog.builder()
                .actionType(actionType)
                .criteria(request.getCriteria())
                .description(request.getDescription())
                .admin(admin)
                .targetUserId(targetUserId)
                .targetPostId(targetPostId)
                .targetCommentId(targetCommentId)
                .build();
                
        moderationLogRepository.save(log);
    }

    @Override
    public List<ModerationLogResponse> getModerationLogs() {
        return moderationLogRepository.findAllByOrderByCreatedDateDesc().stream()
                .map(log -> new ModerationLogResponse(
                        log.getId(),
                        log.getActionType(),
                        log.getCriteria(),
                        log.getDescription(),
                        log.getAdmin().getId(),
                        log.getAdmin().getUsername(),
                        log.getTargetUserId(),
                        log.getTargetPostId(),
                        log.getTargetCommentId(),
                        log.getCreatedDate()
                ))
                .toList();
    }
}
