"use client";

import PostFeed from "@/src/components/PostFeed";

import { useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import { apiFetch } from "@/src/lib/api";

export default function FollowingPage() {
    const { currentUser, loading: authLoading } = useAuth();

    const [posts, setPosts] = useState([]);
    const [feedLoading, setFeedLoading] = useState(true);
    const [feedError, setFeedError] = useState(null);

    useEffect(() => {
        // wait for /me to fetch
        if (authLoading || !currentUser) return;

        let cancelled = false;

        async function fetchFeed() {
            setFeedLoading(true);
            setFeedError(null);

            try {
                const data = await apiFetch("/api/feed/personal");

                if (!cancelled) {
                    setPosts(data);
                }
            } catch (err) {
                if (!cancelled) {
                    setPosts([]);
                    setFeedError(err.message || "Failed to load feed.");
                }
            } finally {
                if (!cancelled) {
                    setFeedLoading(false);
                }
            }
        }

        fetchFeed();

        return () => {
            cancelled = true;
        };
    }, [currentUser, authLoading]);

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
            loading={feedLoading}
            error={feedError}
            emptyMessage="Follow people to see their posts here."
        />
    );
}
