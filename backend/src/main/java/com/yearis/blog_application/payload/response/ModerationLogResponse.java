package com.yearis.blog_application.payload.response;

import com.yearis.blog_application.enums.ModerationActionType;
import com.yearis.blog_application.enums.ReportCriteria;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ModerationLogResponse {

    private Long id;
    private ModerationActionType actionType;
    private ReportCriteria criteria;
    private String description;
    private Long adminId;
    private String adminName;
    private Long targetUserId;
    private Long targetPostId;
    private Long targetCommentId;
    private LocalDateTime createdDate;
}
