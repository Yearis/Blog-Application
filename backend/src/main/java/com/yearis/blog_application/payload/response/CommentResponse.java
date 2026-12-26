package com.yearis.blog_application.payload.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class CommentResponse {

    private Long id;
    private String body;
    private LocalDateTime createdDate;
    private boolean isEdited;
    private int likes;

    @JsonProperty("isLiked")
    private boolean isLiked;

    @JsonProperty("isSaved")
    private boolean isSaved;

    // Flattened Author Info
    private Long authorId;
    private String authorName;

    // Context Info
    private Long postId;
    private Long parentId; // Null if it's a top-level comment
}
