package com.yearis.blog_application.entity;

import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.enums.ReportCriteria;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "moderation_logs")
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@Builder
@ToString
public class ModerationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "action_type", nullable = false, length = 30)
    private ModerationActionType actionType;

    @Enumerated(EnumType.STRING)
    @Column(name = "criteria", nullable = false, length = 30)
    private ReportCriteria criteria;

    @Column(name = "description", length = 500)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_id", nullable = false)
    @ToString.Exclude
    private User admin;

    @Column(name = "target_user_id")
    private Long targetUserId;

    @Column(name = "target_post_id")
    private Long targetPostId;

    @Column(name = "target_comment_id")
    private Long targetCommentId;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;
}
