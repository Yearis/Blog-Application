package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    long countByReportedUserId(Long userId);

    long countByReportedPostId(Long postId);

    long countByReportedCommentId(Long commentId);
}
