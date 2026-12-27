package com.yearis.blog_application.payload.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ContentAppealRequest {

    @NotBlank(message = "Reason cannot be empty")
    @Size(max = 500, message = "Reason must not exceed 500 characters")
    private String reason;
}
