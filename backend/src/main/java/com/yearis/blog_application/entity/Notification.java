package com.yearis.blog_application.entity;

import com.yearis.blog_application.enums.NotificationType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@ToString
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "type")
    private NotificationType type;

    @Column(name = "target_id")
    private Long targetId;

    @Builder.Default
    @Column(name = "`read`")
    private boolean isRead = false;

    @CreationTimestamp
    @Column(name = "created_date")
    private LocalDateTime createdAt;

    // Relationships

    // sender
    @ManyToOne
    @JoinColumn(
            name = "sender_id",
            referencedColumnName = "id",
            nullable = false
    )
    private User sender;

    // recipient
    @ManyToOne
    @JoinColumn(
            name = "recipient_id",
            referencedColumnName = "id",
            nullable = false
    )
    private User recipient;
}
