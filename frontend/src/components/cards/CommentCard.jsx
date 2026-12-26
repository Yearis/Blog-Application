"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
    Minus,
    Plus,
    Trash2,
    Pencil,
    Flag,
    ArrowBigUp,
    MessageSquare,
    Bookmark,
    ChevronDown,
    ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/src/lib/formatDate";
import CommentForm from "@/src/components/forms/CommentForm";
import { apiFetch } from "@/src/lib/api";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

export default function CommentCard({ comment, currentUser = null }) {
    const router = useRouter();
    const queryClient = useQueryClient();

    const [collapsed, setCollapsed] = useState(false);
    const [replyOpen, setReplyOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [showReplies, setShowReplies] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [optimisticLike, setOptimisticLike] = useState(null); // { isLiked, likes } | null
    const [optimisticSaved, setOptimisticSaved] = useState(null); // boolean | null

    const repliesPath = `/api/posts/${comment.postId}/comments/${comment.id}/replies`;

    const {
        data: replies,
        loading: repliesLoading,
        loadingMore: repliesLoadingMore,
        error: repliesError,
        hasMore: hasMoreReplies,
        loadMore: loadMoreReplies,
    } = useInfiniteApiData(repliesPath, {
        pageSize: 10,
        enabled: !collapsed && showReplies,
    });

    const isOwner =
        currentUser?.id != null && currentUser.id === comment.authorId;

    const isLiked = optimisticLike?.isLiked ?? Boolean(comment.isLiked);
    const displayedLikes = optimisticLike?.likes ?? comment.likes;
    const isSaved = optimisticSaved ?? Boolean(comment.isSaved);

    function invalidateCommentLists() {
        const prefix = `/api/posts/${comment.postId}/comments`;

        queryClient.invalidateQueries({
            predicate: (query) =>
                Array.isArray(query.queryKey) &&
                query.queryKey[0] === "api" &&
                typeof query.queryKey[1] === "string" &&
                query.queryKey[1].startsWith(prefix),
        });
    }

    async function handleToggleLike() {
        if (!currentUser) {
            router.push("/login");
            return;
        }

        const nextLiked = !isLiked;
        const nextLikes = Math.max(0, displayedLikes + (nextLiked ? 1 : -1));
        setOptimisticLike({ isLiked: nextLiked, likes: nextLikes });

        try {
            const res = await apiFetch(
                `/api/posts/${comment.postId}/comments/${comment.id}/like`,
                { method: "POST" },
            );

            if (res && typeof res.likes === "number") {
                setOptimisticLike({
                    isLiked: Boolean(res.isLiked),
                    likes: res.likes,
                });
            }

            await invalidateCommentLists();

            queryClient.invalidateQueries({
                queryKey: [
                    "api",
                    `/api/users/${currentUser.id}/liked-comments`,
                ],
            });
        } finally {
            setOptimisticLike(null);
        }
    }

    async function handleToggleSave() {
        if (!currentUser) {
            router.push("/login");
            return;
        }

        const nextSaved = !isSaved;
        setOptimisticSaved(nextSaved);

        try {
            await apiFetch(
                `/api/posts/${comment.postId}/comments/${comment.id}/save`,
                { method: "POST" },
            );

            await invalidateCommentLists();
            queryClient.invalidateQueries({
                queryKey: [
                    "api",
                    `/api/users/${currentUser.id}/saved-comments`,
                ],
            });
        } finally {
            setOptimisticSaved(null);
        }
    }

    async function handleReplySubmit({ body }) {
        if (!currentUser) {
            router.push("/login");
            return;
        }

        await apiFetch(`/api/posts/${comment.postId}/comments`, {
            method: "POST",
            body: { body, parentId: comment.id },
        });

        setShowReplies(true);

        setReplyOpen(false);

        await queryClient.invalidateQueries({
            queryKey: ["api", repliesPath],
        });
    }

    async function handleEditSubmit({ body }) {
        if (!currentUser) {
            router.push("/login");
            return;
        }

        await apiFetch(`/api/posts/${comment.postId}/comments/${comment.id}`, {
            method: "PUT",
            body: { body, parentId: comment.parentId ?? null },
        });

        setIsEditing(false);

        await invalidateCommentLists();
    }

    async function handleDelete() {
        if (!currentUser || deleting) return;
        if (!window.confirm("Delete this comment?")) return;

        setDeleting(true);
        try {
            await apiFetch(
                `/api/posts/${comment.postId}/comments/${comment.id}`,
                { method: "DELETE" },
            );

            await invalidateCommentLists();

            queryClient.invalidateQueries({
                queryKey: [
                    "api",
                    `/api/users/${currentUser.id}/liked-comments`,
                ],
            });

            queryClient.invalidateQueries({
                queryKey: [
                    "api",
                    `/api/users/${currentUser.id}/saved-comments`,
                ],
            });
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="flex gap-2">
            <div className="flex flex-col items-center">
                <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    onClick={() => setCollapsed((prev) => !prev)}
                    aria-label={
                        collapsed ? "Expand comment" : "Collapse comment"
                    }
                    className="mt-0.5 rounded-full"
                >
                    {collapsed ? (
                        <Plus className="h-3 w-3" />
                    ) : (
                        <Minus className="h-3 w-3" />
                    )}
                </Button>

                {/* Reddit-style vertical thread bar */}
                {!collapsed && showReplies && replies.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setCollapsed(true)}
                        aria-label="Collapse thread"
                        className="group mt-1 flex w-4 flex-1 cursor-pointer justify-center"
                    >
                        <span className="h-full w-px bg-border transition-colors group-hover:bg-foreground/50" />
                    </button>
                )}
            </div>

            <div className="min-w-0 flex-1 pb-2">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={`/profile/${comment.authorId}`}
                            className="font-medium text-foreground hover:underline"
                        >
                            {comment.authorName}
                        </Link>

                        <span>{formatRelativeTime(comment.createdDate)}</span>

                        {!collapsed && comment.isEdited && (
                            <span className="rounded-full border border-border px-1.5 py-0.5 text-[11px]">
                                Edited
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        {collapsed ? (
                            isOwner && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                    aria-label="Delete comment"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            )
                        ) : isOwner ? (
                            <>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    aria-label="Edit comment"
                                    onClick={() => setIsEditing(true)}
                                >
                                    <Pencil className="h-3 w-3" />
                                    Edit
                                </Button>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                    aria-label="Delete comment"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <Trash2 className="h-3 w-3" />
                                    {deleting ? "Deleting..." : "Delete"}
                                </Button>
                            </>
                        ) : (
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                aria-label="Report comment"
                            >
                                <Flag className="h-3 w-3" />
                                Report
                            </Button>
                        )}
                    </div>
                </div>

                {!collapsed && (
                    <>
                        {isEditing ? (
                            <div className="mt-2">
                                <CommentForm
                                    isEditing={true}
                                    initialBody={comment.body}
                                    onCancel={() => setIsEditing(false)}
                                    onSubmitComment={handleEditSubmit}
                                />
                            </div>
                        ) : (
                            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                                {comment.body}
                            </p>
                        )}

                        {/* Action buttons */}
                        {!isEditing && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {/* Single Like toggle */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={handleToggleLike}
                                    aria-label={
                                        isLiked
                                            ? "Unlike comment"
                                            : "Like comment"
                                    }
                                    aria-pressed={isLiked}
                                    className={`rounded-full px-2 ${
                                        isLiked
                                            ? "bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 hover:text-orange-600"
                                            : "text-foreground"
                                    }`}
                                >
                                    <ArrowBigUp
                                        className="h-4 w-4"
                                        fill={isLiked ? "currentColor" : "none"}
                                    />
                                    <span>{displayedLikes}</span>
                                </Button>

                                {/* Reply button */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() =>
                                        setReplyOpen((prev) => !prev)
                                    }
                                    className="rounded-full"
                                >
                                    <MessageSquare className="h-3.5 w-3.5" />
                                    <span>Reply</span>
                                </Button>

                                {/* Save button */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={handleToggleSave}
                                    aria-label={
                                        isSaved
                                            ? "Unsave comment"
                                            : "Save comment"
                                    }
                                    aria-pressed={isSaved}
                                    className={`rounded-full ${
                                        isSaved
                                            ? "text-primary"
                                            : "text-foreground"
                                    }`}
                                >
                                    <Bookmark
                                        className="h-3.5 w-3.5"
                                        fill={isSaved ? "currentColor" : "none"}
                                    />
                                    <span>{isSaved ? "Saved" : "Save"}</span>
                                </Button>

                                {/* View / Hide replies toggle */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() =>
                                        setShowReplies((prev) => !prev)
                                    }
                                    className="rounded-full text-muted-foreground hover:text-foreground"
                                >
                                    {showReplies ? (
                                        <>
                                            <ChevronUp className="h-3.5 w-3.5" />
                                            <span>Hide replies</span>
                                        </>
                                    ) : (
                                        <>
                                            <ChevronDown className="h-3.5 w-3.5" />
                                            <span>View replies</span>
                                        </>
                                    )}
                                </Button>
                            </div>
                        )}

                        {/* Inline reply composer */}
                        {replyOpen && (
                            <div className="mt-3">
                                <CommentForm
                                    parentId={comment.id}
                                    placeholder={`Reply to ${comment.authorName ?? "comment"}...`}
                                    onSubmitComment={handleReplySubmit}
                                    onCancel={() => setReplyOpen(false)}
                                />
                            </div>
                        )}

                        {/* Lazy-loaded nested child replies */}
                        {showReplies && (
                            <div className="mt-3 flex flex-col gap-3">
                                {repliesLoading && (
                                    <p className="text-xs text-muted-foreground">
                                        Loading replies...
                                    </p>
                                )}

                                {repliesError && (
                                    <p
                                        role="alert"
                                        className="text-xs text-destructive"
                                    >
                                        {repliesError}
                                    </p>
                                )}

                                {!repliesLoading &&
                                    !repliesError &&
                                    replies.length === 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            No replies yet.
                                        </p>
                                    )}

                                {replies.map((reply) => (
                                    <CommentCard
                                        key={reply.id}
                                        comment={reply}
                                        currentUser={currentUser}
                                    />
                                ))}

                                {hasMoreReplies && (
                                    <div className="pt-1">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            onClick={loadMoreReplies}
                                            disabled={repliesLoadingMore}
                                            className="rounded-full text-muted-foreground hover:text-foreground"
                                        >
                                            {repliesLoadingMore
                                                ? "Loading replies..."
                                                : "Load more replies"}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
