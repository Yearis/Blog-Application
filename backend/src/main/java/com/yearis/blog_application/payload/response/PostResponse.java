package com.yearis.blog_application.payload.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class PostResponse {

    private Long id;
    private String title;
    private String content;
    private LocalDateTime createdDate;
    private boolean isEdited;
    private int likes;

    @JsonProperty("isLiked")
    private boolean isLiked;

    // 1 = liked/upvoted, -1 = unliked/downvoted, 0 = no vote
    private int userVote;

    @JsonProperty("isSaved")
    private boolean isSaved;

    @JsonProperty("isDeleted")
    private boolean isDeleted;

    // We flatten the User object here.
    // Instead of returning the whole User entity (security risk),
    // we just return what the UI needs to display.
    private Long authorId;
    private String authorName;
    private String authorAvatarUrl;
    private long authorFollowersCount;
}
