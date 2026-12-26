"use client";

import PostCard from "@/src/components/cards/PostCard";
import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";

export default function PostFeed({
    title = "",
    description = "",
    posts = [],
    currentUser = null,
    loading = false,
    loadingMore = false,
    error = "",
    emptyMessage = "No posts to show yet.",
    hasMore = false,
    onLoadMore = null,
}) {
    const sentinelRef = useRef(null);

    useEffect(() => {
        if (
            !hasMore ||
            !onLoadMore ||
            loading ||
            loadingMore ||
            !sentinelRef.current
        )
            return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting && !loadingMore) {
                    onLoadMore();
                }
            },
            { rootMargin: "200px" },
        );

        observer.observe(sentinelRef.current);

        return () => {
            observer.disconnect();
        };
    }, [hasMore, onLoadMore, loading, loadingMore]);

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
            {(title || description) && (
                <div className="flex flex-col gap-1">
                    {title && (
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                            {title}
                        </h1>
                    )}
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            )}

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {!loading && posts.length === 0 && !error && (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    {emptyMessage}
                </div>
            )}

            {posts.length > 0 && (
                <div className="flex flex-col gap-4">
                    {posts.map((post) => (
                        <PostCard
                            key={post.id}
                            post={post}
                            currentUser={currentUser}
                            isFullView={false}
                        />
                    ))}
                </div>
            )}

            {loading && (
                <p className="py-4 text-center text-sm text-muted-foreground">
                    Loading posts...
                </p>
            )}

            {!loading && hasMore && onLoadMore && (
                <div className="flex flex-col items-center gap-2 pt-2">
                    <div ref={sentinelRef} className="h-4 w-full" />
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onLoadMore}
                        disabled={loadingMore}
                        className="rounded-full px-6"
                    >
                        {loadingMore ? "Loading..." : "Load more"}
                    </Button>
                </div>
            )}
        </section>
    );
}
