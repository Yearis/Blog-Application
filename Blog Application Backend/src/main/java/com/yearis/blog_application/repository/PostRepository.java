package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface PostRepository extends JpaRepository<Post, Long> {

    @Query("""
        SELECT p FROM Post p
        LEFT JOIN Follow f ON f.following = p.author
        GROUP BY p
        ORDER BY (p.likes + COUNT(f)) DESC, p.createdDate DESC
    """)
    Page<Post> getGlobalFeed(Pageable pageable);

    @Query("""
        SELECT p FROM Post p
        LEFT JOIN Follow f ON f.following = p.author
        WHERE p.author.id IN
            (SELECT fol.following.id FROM Follow fol WHERE fol.follower.id = :userId AND fol.isMuted = false)
        GROUP BY p
        ORDER BY (p.likes + COUNT(f)) DESC, p.createdDate DESC
    """)
    Page<Post> getPersonalFeedByFollowers(Long userId, Pageable pageable);

    Page<Post> findByTitleContaining(String title, Pageable pageable);

    Page<Post> findByAuthorId(Long userId, Pageable pageable);
}
