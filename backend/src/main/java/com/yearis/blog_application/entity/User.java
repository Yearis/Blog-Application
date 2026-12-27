package com.yearis.blog_application.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.Set;

@Entity
@Table(name = "users")
@NoArgsConstructor // using lombok to generate a no arg constructor
@AllArgsConstructor // using lombok to generate all arg constructor
// @Data // using lombok to generate getter/setter and toString methods (BUT this is dangerous)
@Getter
@Setter
@ToString
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "username", unique = true, length = 20)
    private String username;

    @Column(name = "email", unique = true)
    private String email;

    @Column(name = "password", nullable = false)
    private String password;

    @Builder.Default
    private int passwordVersion = 1;

    @Column(name = "about")
    @Builder.Default
    private String about = "Hey there! I am using the Blog App.";

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "avatar_public_id", length = 255)
    private String avatarPublicId;

    @CreationTimestamp
    @Column(name = "joined_date", nullable = false, updatable = false)
    private LocalDateTime joinedDate;

    @Builder.Default
    private boolean isDeleted = false;

    @Builder.Default
    private boolean isBanned = false;

    @Builder.Default
    private boolean isEmailVerified = false;

    @Builder.Default
    @Column(name = "posts_visible", nullable = false)
    private boolean postsVisible = true;

    @Builder.Default
    @Column(name = "comments_visible", nullable = false)
    private boolean commentsVisible = true;

    // this is for relationship to user from role

    // Relationship: Many users -> Many roles
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "users_roles",
            joinColumns = @JoinColumn(name = "user_id", referencedColumnName = "id"),
            inverseJoinColumns = @JoinColumn(name = "role_id", referencedColumnName = "id")
    )
    private Set<Role> roles; // as 1 user can have many roles like a moderator and a user

}
