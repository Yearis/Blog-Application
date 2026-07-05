package com.yearis.blog_application.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "saves", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"user_id", "post_id"}),
        @UniqueConstraint(columnNames = {"user_id", "comment_id"})
})
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@ToString
@Builder
public class Save {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @CreationTimestamp
    @Column(name = "created_date")
    private LocalDateTime createdAt;

    // Relationships

    // user who saved it, 1 user many saves
    @ManyToOne
    @JoinColumn(
            name = "user_id",
            referencedColumnName = "id",
            nullable = false
    )
    private User user;

    // post that's saved, many save -> post
    @ManyToOne
    @JoinColumn(
            name = "post_id",
            referencedColumnName = "id"
            // nullable = true
    )
    private Post post;

    // comment that's saved, many save -> comment
    @ManyToOne
    @JoinColumn(
            name = "comment_id",
            referencedColumnName = "id"
            // nullable = true
    )
    private Comment comment;
}
