package com.yearis.blog_application.payload.request;

import com.yearis.blog_application.enums.AppealTargetType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AppealRequest {

    @NotNull(message = "Appeal target type is required")
    private AppealTargetType targetType;

    @NotNull(message = "Target ID is required")
    private Long targetId;

    @NotBlank(message = "Reason cannot be empty")
    @Size(max = 500, message = "Reason must not exceed 500 characters")
    private String reason;
}
