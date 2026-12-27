package com.yearis.blog_application.mappers;

import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.payload.request.PostRequest;
import com.yearis.blog_application.payload.response.PostResponse;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface PostMapper {

    // Entity -> Response
    @Mapping(source = "author.id", target = "authorId")
    @Mapping(source = "author.avatarUrl", target = "authorAvatarUrl")
    @Mapping(target = "authorName", ignore = true)
    PostResponse mapToResponse(Post post);

    // Response -> Entity
    Post mapToEntity(PostRequest postRequest);

    @AfterMapping
    default void handleAuthorDetails(Post post, @MappingTarget PostResponse response) {
        if (post.getAuthor() != null) {
            response.setAuthorId(post.getAuthor().getId());
            if (post.getAuthor().isDeleted()) {
                response.setAuthorName("[deleted_user]");
                response.setAuthorAvatarUrl(null);
            } else if (post.getAuthor().isBanned()) {
                response.setAuthorName("[banned_user]");
                response.setAuthorAvatarUrl(null);
            } else {
                response.setAuthorName(post.getAuthor().getUsername());
                response.setAuthorAvatarUrl(post.getAuthor().getAvatarUrl());
            }

            if (post.isDeleted()) {
                response.setContent("Sorry, this post was deleted by admin.");
            }
        } else {
            response.setAuthorId(null);
            response.setAuthorAvatarUrl(null);
            if ("[deleted by user]".equals(post.getContent())) {
                response.setAuthorName("[deleted]");
            } else {
                response.setAuthorName("[deleted_user]");
            }
        }
    }
}
