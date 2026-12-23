package com.yearis.blog_application.mappers;

import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.payload.request.RegisterRequest;
import com.yearis.blog_application.payload.response.UserProfileResponse;
import com.yearis.blog_application.payload.response.UserUpdateResponse;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface UserMapper {

    UserProfileResponse mapToProfileResponse(User user);

    UserUpdateResponse mapToUpdateResponse(User user);

    User mapToEntity(RegisterRequest registerRequest);

    @AfterMapping
    default void handleUserProfileStatus(User user, @MappingTarget UserProfileResponse response) {
        if (user.isDeleted()) {
            response.setUsername("[deleted_user]");
        } else if (user.isBanned()) {
            response.setUsername("[banned_user]");
        }
    }

    @AfterMapping
    default void handleUserUpdateStatus(User user, @MappingTarget UserUpdateResponse response) {
        if (user.isDeleted()) {
            response.setUsername("[deleted_user]");
        } else if (user.isBanned()) {
            response.setUsername("[banned_user]");
        }
    }
}
