package com.yearis.blog_application.mappers;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.payload.request.CommentRequest;
import com.yearis.blog_application.payload.response.CommentResponse;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface CommentMapper {

    @Mapping(source = "post.id", target = "postId")
    @Mapping(source = "parent.id", target = "parentId")
    @Mapping(source = "author.avatarUrl", target = "authorAvatarUrl")
    @Mapping(target = "authorId", ignore = true)
    @Mapping(target = "authorName", ignore = true)
    CommentResponse mapToResponse(Comment comment);

    Comment mapToEntity(CommentRequest commentRequest);

    @AfterMapping
    default void handleAuthorDetails(Comment comment, @MappingTarget CommentResponse response) {
        if (comment.getAuthor() != null) {
            
            response.setAuthorId(comment.getAuthor().getId());
            
            if (comment.getAuthor().isDeleted()) {
                response.setAuthorName("[deleted_user]");
                response.setAuthorAvatarUrl(null);
            } else if (comment.getAuthor().isBanned()) {
                response.setAuthorName("[banned_user]");
                response.setAuthorAvatarUrl(null);
            } else {
                response.setAuthorName(comment.getAuthor().getUsername());
                response.setAuthorAvatarUrl(comment.getAuthor().getAvatarUrl());
            }

            if (comment.isDeleted()) {
                response.setBody("Sorry, this comment was deleted by admin.");
            }
        } else {
            
            response.setAuthorId(null);
            response.setAuthorAvatarUrl(null);
            
            if ("[deleted by user]".equals(comment.getBody())) {
                response.setAuthorName("[deleted]");
            } else {
                response.setAuthorName("[deleted_user]");
            }
        }
    }
}
