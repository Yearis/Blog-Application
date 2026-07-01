package com.yearis.blog_application.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "follows", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"follower_id", "following_id"})
})
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@ToString
@Builder
public class Follow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Builder.Default
    @Column(name = "muted")
    private boolean isMuted = false;

    // Relationships: Many users -> Many followers/following

    // user who is following other person
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "follower_id",
            referencedColumnName = "id",
            nullable = false
    )
    private User follower;

    // user that's being followed
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "following_id",
            referencedColumnName = "id",
            nullable = false
    )
    private User following;
}
