package com.yearis.blog_application.payload.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileResponse {
    private Long id;
    private String username;
    private String about;
    private String avatarUrl;
    private LocalDateTime joinedDate;
    private long followersCount;
    private long followingCount;

    @JsonProperty("isFollowing")
    private boolean isFollowing;

    @JsonProperty("isMuted")
    private boolean isMuted;

    private boolean postsVisible;
    private boolean commentsVisible;

    @JsonProperty("isBanned")
    private boolean isBanned;

    @JsonProperty("isDeleted")
    private boolean isDeleted;

    private String avatarUrl;
}
