package com.yearis.blog_application.payload.request;

import com.yearis.blog_application.enums.ReportCriteria;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ModerationActionRequest {

    @NotNull(message = "Moderation criteria is required")
    private ReportCriteria criteria;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
}
