"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import PostCard from "@/src/components/cards/PostCard";
import CommentCard from "@/src/components/cards/CommentCard";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

export default function SavedPage() {
    const { currentUser, loading: authLoading } = useAuth();
    const [activeTab, setActiveTab] = useState("posts"); // "posts" | "comments"

    const canFetch = !authLoading && Boolean(currentUser);

    const {
        data: posts,
        loading: postLoading,
        loadingMore: postsLoadingMore,
        error: postError,
        hasMore: hasMorePosts,
        loadMore: loadMorePosts,
    } = useInfiniteApiData(
        currentUser ? `/api/users/${currentUser.id}/saved-posts` : null,
        { pageSize: 10, enabled: canFetch },
    );

    const {
        data: comments,
        loading: commentLoading,
        loadingMore: commentsLoadingMore,
        error: commentError,
        hasMore: hasMoreComments,
        loadMore: loadMoreComments,
    } = useInfiniteApiData(
        currentUser ? `/api/users/${currentUser.id}/saved-comments` : null,
        { pageSize: 10, enabled: canFetch },
    );

    if (!authLoading && !currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Saved
                </h1>
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    Please log in to view this page.
                </p>
            </section>
        );
    }

    const loading =
        authLoading || (activeTab === "posts" ? postLoading : commentLoading);
    const error = activeTab === "posts" ? postError : commentError;

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Saved
                </h1>
                <p className="text-sm text-muted-foreground">
                    Your private bookmarked posts and comments.
                </p>
            </div>

            <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-border/70 bg-secondary/50 p-1">
                <button
                    type="button"
                    onClick={() => setActiveTab("posts")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                        activeTab === "posts"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Posts
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("comments")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                        activeTab === "comments"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Comments
                </button>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {loading && <Spinner label="Loading..." className="py-6" />}

            {!loading && activeTab === "posts" && (
                <div className="flex flex-col gap-4">
                    {posts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            No saved posts yet.
                        </div>
                    ) : (
                        <>
                            {posts.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    currentUser={currentUser}
                                    isFullView={false}
                                />
                            ))}

                            {hasMorePosts && (
                                <div className="flex justify-center pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={loadMorePosts}
                                        disabled={postsLoadingMore}
                                        className="rounded-full px-6"
                                    >
                                        {postsLoadingMore
                                            ? "Loading..."
                                            : "Load more"}
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {!loading && activeTab === "comments" && (
                <div className="flex flex-col gap-4">
                    {comments.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            No saved comments yet.
                        </div>
                    ) : (
                        <>
                            {comments.map((comment) => (
                                <div
                                    key={comment.id}
                                    className="rounded-xl border border-border bg-card p-4 shadow-sm"
                                >
                                    <CommentCard
                                        comment={comment}
                                        currentUser={currentUser}
                                    />
                                </div>
                            ))}

                            {hasMoreComments && (
                                <div className="flex justify-center pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={loadMoreComments}
                                        disabled={commentsLoadingMore}
                                        className="rounded-full px-6"
                                    >
                                        {commentsLoadingMore
                                            ? "Loading..."
                                            : "Load more"}
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </section>
    );
}
