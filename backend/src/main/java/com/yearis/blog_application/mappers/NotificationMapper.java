package com.yearis.blog_application.mappers;

import com.yearis.blog_application.entity.Notification;
import com.yearis.blog_application.payload.response.NotificationResponse;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.CommentRepository;
import org.mapstruct.*;
import org.mapstruct.ReportingPolicy;
import org.springframework.beans.factory.annotation.Autowired;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public abstract class NotificationMapper {

    protected PostRepository postRepository;
    protected CommentRepository commentRepository;

    @Autowired
    public void setPostRepository(PostRepository postRepository) {
        this.postRepository = postRepository;
    }
    @Autowired
    public void setCommentRepository(CommentRepository commentRepository) {
        this.commentRepository = commentRepository;
    }

    @Mapping(source = "sender.id", target = "senderId")
    @Mapping(source = "sender.username", target = "senderName")
    @Mapping(target = "message", ignore = true)
    public abstract NotificationResponse mapToResponse(Notification notification);

    @AfterMapping
    protected void buildMessage(Notification notification, @MappingTarget NotificationResponse response) {
        String senderName = notification.getSender().getUsername();
        Long targetId = notification.getTargetId();

        String message = switch (notification.getType()) {
            case FOLLOW -> 
                senderName + " started following you";
            case LIKE_POST -> 
                senderName + " liked your post: '" + getPostTitle(targetId) + "'";
            case COMMENT -> 
                senderName + " commented on your post: '" + getPostTitle(targetId) + "'";
            case LIKE_COMMENT -> 
                senderName + " liked your comment: '" + getCommentBody(targetId) + "'";
            case REPLY -> 
                senderName + " replied to your comment: '" + getCommentBody(targetId) + "'";
            case POST ->
                senderName + " published a new post: '" + getPostTitle(targetId) + "'";
            case DELETED ->
                "Your content was removed by a moderator (" + senderName + ")";
            case REPORT ->
                senderName + " submitted a new report (#" + targetId + ")";
            default -> 
                "New notification from " + senderName;
        };
        
        response.setMessage(message);
    }

    private String getPostTitle(Long postId) {
        return postRepository.findById(postId)
                .map(post -> post.getTitle())
                .orElse("[deleted post]");
    }

    private String getCommentBody(Long commentId) {
        return commentRepository.findById(commentId)
                .map(comment -> comment.getBody())
                .orElse("[deleted comment]");
    }
}
