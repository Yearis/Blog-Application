package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.Report;
import com.yearis.blog_application.payload.response.ReportSummaryResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    long countByReportedUserId(Long userId);

    long countByReportedPostId(Long postId);

    long countByReportedCommentId(Long commentId);

    long countByResolvedFalse();

    // Grouped unresolved summaries (sorted by latest report first)
    @Query("""
        SELECT new com.yearis.blog_application.payload.response.ReportSummaryResponse(
            r.reportedUser.id, r.reportedUser.username, COUNT(r), MAX(r.createdDate)
        )
        FROM Report r
        WHERE r.reportedUser IS NOT NULL AND r.resolved = false
        GROUP BY r.reportedUser.id, r.reportedUser.username
        ORDER BY MAX(r.createdDate) DESC
    """)
    List<ReportSummaryResponse> findUnresolvedUserReportSummaries();

    @Query("""
        SELECT new com.yearis.blog_application.payload.response.ReportSummaryResponse(
            r.reportedPost.id, r.reportedPost.title, COUNT(r), MAX(r.createdDate)
        )
        FROM Report r
        WHERE r.reportedPost IS NOT NULL AND r.reportedComment IS NULL AND r.resolved = false
        GROUP BY r.reportedPost.id, r.reportedPost.title
        ORDER BY MAX(r.createdDate) DESC
    """)
    List<ReportSummaryResponse> findUnresolvedPostReportSummaries();

    @Query("""
        SELECT new com.yearis.blog_application.payload.response.ReportSummaryResponse(
            r.reportedComment.id, r.reportedComment.body, COUNT(r), MAX(r.createdDate)
        )
        FROM Report r
        WHERE r.reportedComment IS NOT NULL AND r.resolved = false
        GROUP BY r.reportedComment.id, r.reportedComment.body
        ORDER BY MAX(r.createdDate) DESC
    """)
    List<ReportSummaryResponse> findUnresolvedCommentReportSummaries();

    // Individual unresolved report details (sorted by latest first)
    List<Report> findByResolvedFalseOrderByCreatedDateDesc();

    List<Report> findByReportedUserIdAndResolvedFalseOrderByCreatedDateDesc(Long userId);

    List<Report> findByReportedPostIdAndReportedCommentIsNullAndResolvedFalseOrderByCreatedDateDesc(Long postId);

    List<Report> findByReportedCommentIdAndResolvedFalseOrderByCreatedDateDesc(Long commentId);

    // Bulk resolve queries
    @Modifying
    @Query("UPDATE Report r SET r.resolved = true WHERE r.reportedUser.id = :userId AND r.resolved = false")
    int resolveAllByReportedUserId(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE Report r SET r.resolved = true WHERE r.reportedPost.id = :postId AND r.reportedComment IS NULL AND r.resolved = false")
    int resolveAllByReportedPostId(@Param("postId") Long postId);

    @Modifying
    @Query("UPDATE Report r SET r.resolved = true WHERE r.reportedComment.id = :commentId AND r.resolved = false")
    int resolveAllByReportedCommentId(@Param("commentId") Long commentId);
}
