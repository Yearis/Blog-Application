package com.yearis.blog_application.payload.request;

import com.yearis.blog_application.enums.AppealStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AppealReviewRequest {

    @NotNull(message = "Review status is required")
    private AppealStatus status;

    @Size(max = 500, message = "Admin response must not exceed 500 characters")
    private String adminResponse;
}
