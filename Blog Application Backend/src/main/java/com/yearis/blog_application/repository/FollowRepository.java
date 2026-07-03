package com.yearis.blog_application.repository;

import com.yearis.blog_application.entity.Follow;
import com.yearis.blog_application.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface FollowRepository extends JpaRepository<Follow, Long> {
    Optional<Follow> findByFollowerAndFollowing(User follower, User following);

    // we want the users who are following me, which means my user id in their following
    @Query("SELECT f.follower FROM Follow f WHERE f.following.id = :userId")
    Page<User> getFollowersById(Long userId, Pageable pageable);

    // we want all the users I'm following, which means rows where my userId is the follower
    @Query("SELECT f.following FROM Follow f WHERE f.follower.id = :userId")
    Page<User> getFollowingById(Long userId, Pageable pageable);

    // count of people whose following_id has my userId (counts my followers)
    @Query("SELECT COUNT(f.following) FROM Follow f WHERE f.following.id = :userId")
    Long countFollowersByUserId(Long userId);

    // count of people whose userId is in my follower_id (counts who I am following)
    @Query("SELECT COUNT(f.following) FROM Follow f WHERE f.follower.id = :userId")
    Long countFollowingByUserId(Long userId);

    @Query("SELECT f.following FROM Follow f WHERE f.follower.id = :userId AND f.isMuted = false")
    List<User> getUnmutedFollowersById(Long userId);
}
