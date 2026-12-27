package com.yearis.blog_application.payload.response;

import com.yearis.blog_application.enums.AppealStatus;
import com.yearis.blog_application.enums.AppealTargetType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AppealResponse {

    private Long id;
    private Long userId;
    private String username;
    private AppealTargetType targetType;
    private Long targetId;
    private String reason;
    private AppealStatus status;
    private String adminResponse;
    private Long reviewedById;
    private String reviewedByName;
    private LocalDateTime createdDate;
    private LocalDateTime reviewedDate;
}
