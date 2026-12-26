"use client";

import PostFeed from "@/src/components/PostFeed";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";

export default function HomePage() {
    const { currentUser, loading: authLoading } = useAuth();

    const path = currentUser
        ? "/api/feed/recommendations"
        : "/api/feed/global";

    const {
        data: posts,
        loading: feedLoading,
        error: feedError,
    } = useApiData(path, {
        initialData: [],
        enabled: !authLoading,
    });

    return (
        <PostFeed
            title="Home"
            posts={posts}
            currentUser={currentUser}
            loading={authLoading || feedLoading}
            error={feedError}
            emptyMessage="No posts in your feed yet."
        />
    );
}
