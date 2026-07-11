package com.yearis.blog_application.payload.request;

import com.yearis.blog_application.enums.ReportCriteria;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;

@Getter
@Setter
@ToString
public class ReportRequest {

    private Long reportedUserId;
    private Long reportedPostId;
    private Long reportedCommentId;

    @NotNull(message = "Report criteria is required")
    private ReportCriteria criteria;
}
