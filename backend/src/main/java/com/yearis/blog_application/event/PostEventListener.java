package com.yearis.blog_application.event;

import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.repository.FollowRepository;
import com.yearis.blog_application.service.NotificationService;
import com.yearis.blog_application.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;

@Component
@RequiredArgsConstructor
public class PostEventListener {

    private final FollowRepository followRepository;
    private final NotificationService notificationService;
    private final RecommendationService recommendationService;

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handlePostCreated(PostCreatedEvent event) {

        List<User> followers = followRepository.getUnmutedFollowersById(event.authorId());

        for (User follower : followers) {
            notificationService.createNotification(
                    event.authorId(),
                    follower.getId(),
                    event.postId(),
                    NotificationType.POST
            );
        }

        recommendationService.savePostVector(event.postId(), event.contentToEmbed());
    }
}
