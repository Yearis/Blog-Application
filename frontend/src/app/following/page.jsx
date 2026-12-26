"use client";

import PostFeed from "@/src/components/PostFeed";
import { useAuth } from "@/src/context/AuthContext";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

export default function FollowingPage() {
    const { currentUser, loading: authLoading } = useAuth();

    const {
        data: posts,
        loading: feedLoading,
        loadingMore,
        error: feedError,
        hasMore,
        loadMore,
    } = useInfiniteApiData("/api/feed/personal", {
        pageSize: 10,
        enabled: !authLoading && Boolean(currentUser),
    });

    if (!authLoading && !currentUser) {
        return (
            <PostFeed
                title="Following"
                description="Latest posts from people you follow."
                posts={[]}
                currentUser={null}
                loading={false}
                error="Please log in to view this page."
            />
        );
    }

    return (
        <PostFeed
            title="Following"
            description="Latest posts from people you follow."
            posts={posts}
            currentUser={currentUser}
            loading={authLoading || feedLoading}
            loadingMore={loadingMore}
            error={feedError}
            hasMore={hasMore}
            onLoadMore={loadMore}
            emptyMessage="Follow people to see their posts here."
        />
    );
}
