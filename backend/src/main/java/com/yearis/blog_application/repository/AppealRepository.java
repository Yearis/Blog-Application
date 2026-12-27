package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.Appeal;
import com.yearis.blog_application.enums.AppealStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AppealRepository extends JpaRepository<Appeal, Long> {

    List<Appeal> findByUserIdOrderByCreatedDateDesc(Long userId);

    List<Appeal> findByStatusOrderByCreatedDateDesc(AppealStatus status);

    List<Appeal> findByStatusNotOrderByReviewedDateDesc(AppealStatus status);

    List<Appeal> findAllByOrderByCreatedDateDesc();
}
