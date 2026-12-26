"use client";

import PostFeed from "@/src/components/PostFeed";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";

export default function FollowingPage() {
    const { currentUser, loading: authLoading } = useAuth();

    const {
        data: posts,
        loading: feedLoading,
        error: feedError,
    } = useApiData("/api/feed/personal", {
        initialData: [],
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
            error={feedError}
            emptyMessage="Follow people to see their posts here."
        />
    );
}
