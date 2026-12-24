package com.yearis.blog_application.event;

public record PostCreatedEvent(
        Long postId,
        Long authorId,
        String contentToEmbed
) {
}
