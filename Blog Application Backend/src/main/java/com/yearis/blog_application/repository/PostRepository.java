package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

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

    @Query("""
        SELECT p.id FROM Post p
        WHERE p.author.id IN (
                SELECT f.following.id\s
                FROM Follow f\s
                WHERE f.follower.id = :userId
                AND f.isMuted = false\s
            )       \s
   \s""")
    List<Long> findPostIdsByFollowedCreators(Long userId);

    @Query("""
        SELECT p FROM Post p
        LEFT JOIN Follow f ON f.following = p.author
        WHERE p.id IN :postIds
        GROUP BY p
        ORDER BY (p.likes + COUNT(f)) DESC, p.createdDate DESC
    """)
    List<Post> getRecommendationsByIds(List<Long> postIds);

    Page<Post> findByTitleContaining(String title, Pageable pageable);

    Page<Post> findByAuthorId(Long userId, Pageable pageable);

    @Modifying
    @Query(value = "UPDATE posts SET is_deleted = false WHERE id = :id", nativeQuery = true)
    void restorePostById(@Param("id") Long id);
}
