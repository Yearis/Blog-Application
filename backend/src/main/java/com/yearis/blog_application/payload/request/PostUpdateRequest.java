package com.yearis.blog_application.payload.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PostUpdateRequest {

    @Size(min = 20, max = 5000, message = "Content must be between 20 and 5000 characters")
    private String content;
}
