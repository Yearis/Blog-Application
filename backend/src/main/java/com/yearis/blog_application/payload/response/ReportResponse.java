package com.yearis.blog_application.payload.response;

import com.yearis.blog_application.enums.ReportCriteria;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {

    private Long id;
    private ReportCriteria criteria;
    private String description;
    private boolean resolved;
    private LocalDateTime createdDate;

    private Long reporterId;
    private String reporterName;

    private Long reportedUserId;
    private Long reportedPostId;
    private Long reportedCommentId;
}
