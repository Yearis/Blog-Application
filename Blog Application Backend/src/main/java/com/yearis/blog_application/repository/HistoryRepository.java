package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.History;
import com.yearis.blog_application.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface HistoryRepository extends JpaRepository<History, Long> {

    Optional<History> findByUserIdAndPostId(Long userId, Long postId);

    @Query("""
        SELECT h.post
        FROM History h
        WHERE h.user.id = :userId
""")
    Page<Post> getHistoryByUser_Id(Long userId, Pageable pageable);
}
