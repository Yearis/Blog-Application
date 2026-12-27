package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.ModerationLog;
import com.yearis.blog_application.enums.ModerationActionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ModerationLogRepository extends JpaRepository<ModerationLog, Long> {

    List<ModerationLog> findAllByOrderByCreatedDateDesc();

    Optional<ModerationLog> findTopByTargetUserIdAndActionTypeOrderByCreatedDateDesc(
            Long targetUserId,
            ModerationActionType actionType
    );
}
