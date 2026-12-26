"use client";

import PostFeed from "@/src/components/PostFeed";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";

export default function HistoryPage() {
    const { currentUser, loading: authLoading } = useAuth();

    const {
        data: posts,
        loading: feedLoading,
        error: feedError,
    } = useApiData("/api/feed/history", {
        initialData: [],
        enabled: !authLoading && Boolean(currentUser),
    });

    if (!authLoading && !currentUser) {
        return (
            <PostFeed
                title="History"
                description="Posts you've recently viewed."
                posts={[]}
                currentUser={null}
                loading={false}
                error="Please log in to view this page."
            />
        );
    }

    return (
        <PostFeed
            title="History"
            description="Posts you've recently viewed."
            posts={posts}
            currentUser={currentUser}
            loading={authLoading || feedLoading}
            error={feedError}
            emptyMessage="Your reading history is empty."
        />
    );
}
