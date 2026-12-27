"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";
import { apiFetch } from "@/src/lib/api";
import { formatRelativeTime } from "@/src/lib/formatDate";

const TABS = [
    { id: "posts", label: "Posts" },
    { id: "comments", label: "Comments" },
    { id: "users", label: "Users" },
];

export default function AdminDeletedPage() {
    const [activeTab, setActiveTab] = useState("posts");
    const [restoringKey, setRestoringKey] = useState(null);
    const [actionError, setActionError] = useState("");
    const queryClient = useQueryClient();

    const {
        data: deletedPosts,
        loading: postsLoading,
        loadingMore: postsLoadingMore,
        error: postsError,
        hasMore: hasMorePosts,
        loadMore: loadMorePosts,
    } = useInfiniteApiData("/api/admin/posts/deleted", {
        pageSize: 10,
        enabled: activeTab === "posts",
    });

    const {
        data: deletedComments,
        loading: commentsLoading,
        loadingMore: commentsLoadingMore,
        error: commentsError,
        hasMore: hasMoreComments,
        loadMore: loadMoreComments,
    } = useInfiniteApiData("/api/admin/comments/deleted", {
        pageSize: 10,
        enabled: activeTab === "comments",
    });

    const {
        data: deletedUsers,
        loading: usersLoading,
        error: usersError,
    } = useApiData("/api/admin/users/deleted", {
        initialData: [],
        enabled: activeTab === "users",
    });

    async function handleRestore(type, id) {
        const key = `${type}-${id}`;
        setActionError("");
        setRestoringKey(key);
        try {
            const endpoint =
                type === "post"
                    ? `/api/admin/posts/${id}/restore`
                    : type === "comment"
                      ? `/api/admin/comments/${id}/restore`
                      : `/api/admin/users/${id}/restore`;
            await apiFetch(endpoint, { method: "PUT" });

            queryClient.invalidateQueries({
                queryKey: ["api", `/api/admin/${type}s/deleted`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/stats"],
            });
        } catch (err) {
            setActionError(err.message || `Failed to restore ${type}.`);
        } finally {
            setRestoringKey(null);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <div className="flex items-center gap-2.5">
                <Trash2 className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Deleted content
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Click any item to inspect it, or restore it directly.
                    </p>
                </div>
            </div>

            <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-border/70 bg-secondary/50 p-1">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                            setActiveTab(tab.id);
                            setActionError("");
                        }}
                        className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                            activeTab === tab.id
                                ? "bg-card text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {actionError && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {actionError}
                </p>
            )}

            {activeTab === "posts" && (
                <div className="flex flex-col gap-3">
                    {postsError && (
                        <p role="alert" className="text-sm text-destructive">
                            {postsError}
                        </p>
                    )}
                    {postsLoading && (
                        <Spinner label="Loading deleted posts..." className="py-8" />
                    )}
                    {!postsLoading && !postsError && deletedPosts.length === 0 && (
                        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                            No deleted posts found.
                        </div>
                    )}
                    {!postsLoading &&
                        deletedPosts.map((post) => {
                            const isRestoring = restoringKey === `post-${post.id}`;
                            return (
                                <div
                                    key={post.id}
                                    className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm"
                                >
                                    <Link
                                        href={`/post/${post.id}`}
                                        className="min-w-0 flex-1 group"
                                    >
                                        <p className="text-xs text-muted-foreground">
                                            {post.authorName} ·{" "}
                                            {formatRelativeTime(post.createdDate)}
                                        </p>
                                        <h2 className="mt-0.5 truncate text-sm font-semibold text-foreground group-hover:underline">
                                            {post.title}
                                        </h2>
                                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                            {post.content}
                                        </p>
                                    </Link>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isRestoring}
                                        onClick={() => handleRestore("post", post.id)}
                                        className="shrink-0 rounded-full text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                    >
                                        {isRestoring ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <RotateCcw className="h-3.5 w-3.5" />
                                        )}
                                        <span>Restore</span>
                                    </Button>
                                </div>
                            );
                        })}
                    {hasMorePosts && (
                        <div className="flex justify-center pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={loadMorePosts}
                                disabled={postsLoadingMore}
                                className="rounded-full"
                            >
                                {postsLoadingMore && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                <span>
                                    {postsLoadingMore ? "Loading..." : "Load more"}
                                </span>
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {activeTab === "comments" && (
                <div className="flex flex-col gap-3">
                    {commentsError && (
                        <p role="alert" className="text-sm text-destructive">
                            {commentsError}
                        </p>
                    )}
                    {commentsLoading && (
                        <Spinner
                            label="Loading deleted comments..."
                            className="py-8"
                        />
                    )}
                    {!commentsLoading &&
                        !commentsError &&
                        deletedComments.length === 0 && (
                            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                                No deleted comments found.
                            </div>
                        )}
                    {!commentsLoading &&
                        deletedComments.map((comment) => {
                            const isRestoring =
                                restoringKey === `comment-${comment.id}`;
                            return (
                                <div
                                    key={comment.id}
                                    className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm"
                                >
                                    <Link
                                        href={`/post/${comment.postId}/comment/${comment.id}`}
                                        className="min-w-0 flex-1 group"
                                    >
                                        <p className="text-xs text-muted-foreground">
                                            {comment.authorName} · Post #
                                            {comment.postId} ·{" "}
                                            {formatRelativeTime(comment.createdDate)}
                                        </p>
                                        <p className="mt-1 line-clamp-2 text-sm text-foreground group-hover:underline">
                                            {comment.body}
                                        </p>
                                    </Link>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isRestoring}
                                        onClick={() =>
                                            handleRestore("comment", comment.id)
                                        }
                                        className="shrink-0 rounded-full text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                    >
                                        {isRestoring ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <RotateCcw className="h-3.5 w-3.5" />
                                        )}
                                        <span>Restore</span>
                                    </Button>
                                </div>
                            );
                        })}
                    {hasMoreComments && (
                        <div className="flex justify-center pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={loadMoreComments}
                                disabled={commentsLoadingMore}
                                className="rounded-full"
                            >
                                {commentsLoadingMore && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                <span>
                                    {commentsLoadingMore
                                        ? "Loading..."
                                        : "Load more"}
                                </span>
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {activeTab === "users" && (
                <div className="flex flex-col gap-3">
                    {usersError && (
                        <p role="alert" className="text-sm text-destructive">
                            {usersError}
                        </p>
                    )}
                    {usersLoading && (
                        <Spinner label="Loading deleted users..." className="py-8" />
                    )}
                    {!usersLoading && !usersError && deletedUsers.length === 0 && (
                        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                            No deleted users found.
                        </div>
                    )}
                    {!usersLoading &&
                        deletedUsers.map((user) => {
                            const isRestoring = restoringKey === `user-${user.id}`;
                            return (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm"
                                >
                                    <Link
                                        href={`/profile/${user.id}`}
                                        className="min-w-0 flex-1 group"
                                    >
                                        <p className="font-semibold text-foreground group-hover:underline">
                                            {user.username}
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            User #{user.id} ·{" "}
                                            {user.about || "No bio"}
                                        </p>
                                    </Link>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isRestoring}
                                        onClick={() => handleRestore("user", user.id)}
                                        className="shrink-0 rounded-full text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                    >
                                        {isRestoring ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <RotateCcw className="h-3.5 w-3.5" />
                                        )}
                                        <span>Restore</span>
                                    </Button>
                                </div>
                            );
                        })}
                </div>
            )}
        </section>
    );
}
