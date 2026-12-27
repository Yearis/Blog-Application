package com.yearis.blog_application.payload.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.yearis.blog_application.enums.ReportCriteria;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CurrentUserResponse {

    private Long id;
    private String username;
    private String email;
    private String about;
    private String avatarUrl;
    private LocalDateTime joinedDate;

    @JsonProperty("isEmailVerified")
    private boolean isEmailVerified;

    private Set<String> roles;
    private long followersCount;
    private long followingCount;

    private boolean postsVisible;
    private boolean commentsVisible;

    @JsonProperty("isBanned")
    private boolean isBanned;
    private ReportCriteria banReason;
    private String banDescription;

    private String avatarUrl;
}