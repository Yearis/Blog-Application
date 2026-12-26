"use client";

import PostFeed from "@/src/components/PostFeed";
import { useAuth } from "@/src/context/AuthContext";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

export default function HomePage() {
    const { currentUser, loading: authLoading } = useAuth();

    const path = currentUser
        ? "/api/feed/recommendations"
        : "/api/feed/global";

    const {
        data: posts,
        loading: feedLoading,
        loadingMore,
        error: feedError,
        hasMore,
        loadMore,
    } = useInfiniteApiData(path, {
        pageSize: 10,
        enabled: !authLoading,
    });

    return (
        <PostFeed
            title="Home"
            posts={posts}
            currentUser={currentUser}
            loading={authLoading || feedLoading}
            loadingMore={loadingMore}
            error={feedError}
            hasMore={hasMore}
            onLoadMore={loadMore}
            emptyMessage="No posts in your feed yet."
        />
    );
}
