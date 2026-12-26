"use client";

import PostFeed from "@/src/components/PostFeed";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../lib/api";

export default function HomePage() {
    const { currentUser, loading: authLoading } = useAuth();

    const [posts, setPosts] = useState([]);
    const [feedLoading, setFeedLoading] = useState(true);
    const [feedError, setFeedError] = useState(null);

    useEffect(() => {
        // wait for /me to fetch
        if (authLoading) return;

        let cancelled = false;

        async function fetchFeed() {
            setFeedLoading(true);
            setFeedError(null);

            try {
                const path = currentUser
                    ? "/api/feed/recommendations"
                    : "/api/feed/global";

                const data = await apiFetch(path);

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

    return (
        <PostFeed
            title="Home"
            posts={posts}
            currentUser={currentUser}
            loading={feedLoading}
            error={feedError}
            emptyMessage="No posts in your feed yet."
        />
    );
}
