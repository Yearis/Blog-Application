package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.ModerationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ModerationLogRepository extends JpaRepository<ModerationLog, Long> {

    List<ModerationLog> findAllByOrderByCreatedDateDesc();
}
