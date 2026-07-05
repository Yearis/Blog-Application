package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SaveRepository extends JpaRepository<Save, Long> {

    Optional<Save> findByUserAndPost(User currentUser, Post post);

    Optional<Save> findByUserAndComment(User currentUser, Comment comment);

    Page<Save> findByUserIdAndPostIsNotNull(Long userId, Pageable pageable);

    Page<Save> findByUserIdAndCommentIsNotNull(Long userId, Pageable pageable);
}
