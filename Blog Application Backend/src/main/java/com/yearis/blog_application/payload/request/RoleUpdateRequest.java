package com.yearis.blog_application.payload.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;

@Getter
@Setter
@ToString
public class RoleUpdateRequest {

    @NotNull(message = "User ID is required")
    private Long userId;

    @NotBlank(message = "Target role name is required")
    private String roleName;
}
