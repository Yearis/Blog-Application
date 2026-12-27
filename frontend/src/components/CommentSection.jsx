"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import CommentForm from "@/src/components/forms/CommentForm";
import CommentCard from "@/src/components/cards/CommentCard";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { apiFetch } from "@/src/lib/api";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

export default function CommentSection({ postId }) {
    const [sortBy, setSortBy] = useState("default"); // "default" | "bylikes" | "time"

    const { currentUser } = useAuth();
    const router = useRouter();
    const queryClient = useQueryClient();

    const commentsPath = `/api/posts/${postId}/comments?sortBy=${sortBy}`;

    const {
        data: comments,
        loading,
        loadingMore,
        error,
        hasMore,
        loadMore,
    } = useInfiniteApiData(commentsPath, { pageSize: 10 });

    async function handleAddComment({ body }) {
        if (!currentUser) {
            router.push("/login");
            return;
        }

        await apiFetch(`/api/posts/${postId}/comments`, {
            method: "POST",
            body: { body, parentId: null },
        });

        const prefix = `/api/posts/${postId}/comments`;
        await queryClient.invalidateQueries({
            predicate: (query) =>
                Array.isArray(query.queryKey) &&
                query.queryKey[0] === "api" &&
                typeof query.queryKey[1] === "string" &&
                query.queryKey[1].startsWith(prefix),
        });
    }

    return (
        <section id="comments" className="flex flex-col gap-5">
            {/* Top-level comment composer (parentId = null) */}
            <CommentForm
                parentId={null}
                placeholder="Add a comment..."
                onSubmitComment={handleAddComment}
            />

            {/* Sort bar */}
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                    Comments ({comments.length})
                </h2>

                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    Sort by
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
                    >
                        <option value="default">Best</option>
                        <option value="bylikes">Most liked</option>
                        <option value="time">Newest</option>
                    </select>
                </label>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {loading && (
                <Spinner label="Loading comments..." className="py-6" />
            )}

            {!loading && !error && comments.length === 0 && (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No comments yet. Be the first to share your thoughts!
                </div>
            )}

            {/* Comment list */}
            {!loading && comments.length > 0 && (
                <div className="flex flex-col gap-4">
                    {comments.map((comment) => (
                        <CommentCard
                            key={comment.id}
                            comment={comment}
                            currentUser={currentUser}
                        />
                    ))}

                    {hasMore && (
                        <div className="flex justify-center pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={loadMore}
                                disabled={loadingMore}
                                className="rounded-full px-6"
                            >
                                {loadingMore ? "Loading..." : "Load more"}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
