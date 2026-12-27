package com.yearis.blog_application.payload.response;

public record AdminStatsResponse(
        long totalUsers,
        long totalPosts,
        long bannedUsers,
        long pendingReports
) {
}
