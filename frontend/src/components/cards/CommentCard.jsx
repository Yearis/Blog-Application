/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
    Minus,
    Plus,
    Trash2,
    Pencil,
    ArrowBigUp,
    ArrowBigDown,
    MessageSquare,
    Bookmark,
    ChevronDown,
    ChevronUp,
    Loader2,
    RotateCcw,
    ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ReportButton from "@/src/components/buttons/ReportButton";
import { formatRelativeTime } from "@/src/lib/formatDate";
import { isAdminUser } from "@/src/lib/roles";
import CommentForm from "@/src/components/forms/CommentForm";
import { apiFetch } from "@/src/lib/api";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";
import { useNotif } from "@/src/components/providers/NotificationProvider";

export default function CommentCard({ comment, currentUser = null }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { showErrorToast } = useNotif();

    const [collapsed, setCollapsed] = useState(false);
    const [replyOpen, setReplyOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [showReplies, setShowReplies] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [voting, setVoting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [highlighted, setHighlighted] = useState(false);
    const cardRef = useRef(null);

    useEffect(() => {
        const targetHash = `#comment-${comment.id}`;
        let timeoutId;

        function checkHash() {
            if (window.location.hash !== targetHash) return;
            cardRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            setHighlighted(true);
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => setHighlighted(false), 2500);
        }

        checkHash();
        window.addEventListener("hashchange", checkHash);
        return () => {
            window.removeEventListener("hashchange", checkHash);
            clearTimeout(timeoutId);
        };
    }, [comment.id]);

    const [optimisticVote, setOptimisticVote] = useState(null); // { userVote, likes } | null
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
    const isAdmin = isAdminUser(currentUser);
    const isAdminDeleted =
        comment.isDeleted && comment.body !== "[deleted by user]";
    const displayedBody =
        isAdminDeleted && !isOwner && !isAdmin
            ? "[deleted by admin]"
            : comment.body;

    const currentVote =
        optimisticVote?.userVote ??
        (typeof comment.userVote === "number"
            ? comment.userVote
            : comment.isLiked
              ? 1
              : 0);
    const displayedLikes = optimisticVote?.likes ?? comment.likes;
    const isSaved = optimisticSaved ?? Boolean(comment.isSaved);

    function invalidateCommentLists() {
        const prefix = `/api/posts/${comment.postId}/comments`;

        return queryClient.invalidateQueries({
            predicate: (query) =>
                Array.isArray(query.queryKey) &&
                query.queryKey[0] === "api" &&
                typeof query.queryKey[1] === "string" &&
                query.queryKey[1].startsWith(prefix),
        });
    }

    async function handleVote(direction) {
        if (comment.isDeleted || voting) return;
        if (!currentUser) {
            router.push("/login");
            return;
        }

        const nextVote = currentVote === direction ? 0 : direction;
        const delta = nextVote - currentVote;
        const nextLikes = displayedLikes + delta;

        setVoting(true);
        setOptimisticVote({ userVote: nextVote, likes: nextLikes });

        const endpoint =
            direction === 1
                ? `/api/posts/${comment.postId}/comments/${comment.id}/like`
                : `/api/posts/${comment.postId}/comments/${comment.id}/unlike`;

        try {
            const res = await apiFetch(endpoint, { method: "POST" });

            if (res && typeof res.likes === "number") {
                setOptimisticVote({
                    userVote:
                        typeof res.userVote === "number"
                            ? res.userVote
                            : res.isLiked
                              ? 1
                              : 0,
                    likes: res.likes,
                });
            }

            await Promise.all([
                invalidateCommentLists(),
                queryClient.invalidateQueries({
                    queryKey: [
                        "api",
                        `/api/users/${currentUser.id}/liked-comments`,
                    ],
                }),
            ]);
        } catch (err) {
            showErrorToast(err?.message || "Couldn't update vote.");
        } finally {
            setOptimisticVote(null);
            setVoting(false);
        }
    }

    async function handleToggleSave() {
        if (!currentUser) {
            router.push("/login");
            return;
        }
        if (saving) return;

        const nextSaved = !isSaved;
        setSaving(true);
        setOptimisticSaved(nextSaved);

        try {
            await apiFetch(
                `/api/posts/${comment.postId}/comments/${comment.id}/save`,
                { method: "POST" },
            );

            await Promise.all([
                invalidateCommentLists(),
                queryClient.invalidateQueries({
                    queryKey: [
                        "api",
                        `/api/users/${currentUser.id}/saved-comments`,
                    ],
                }),
            ]);
        } catch (err) {
            showErrorToast(err?.message || "Couldn't save comment.");
        } finally {
            setOptimisticSaved(null);
            setSaving(false);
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

    // Owner delete: DELETE /api/posts/{postId}/comments/{commentId}
    async function handleDelete() {
        if (!currentUser || deleting) return;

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

    // Admin delete (someone else's comment): DELETE /api/admin/posts/{postId}/comments/{commentId}
    async function handleAdminDelete() {
        if (!isAdmin || deleting) return;

        setDeleting(true);
        try {
            await apiFetch(
                `/api/admin/posts/${comment.postId}/comments/${comment.id}`,
                { method: "DELETE" },
            );

            await invalidateCommentLists();
        } finally {
            setDeleting(false);
        }
    }

    // Admin restore: PUT /api/admin/comments/{commentId}/restore
    async function handleAdminRestore() {
        if (!isAdmin || restoring) return;

        setRestoring(true);
        try {
            await apiFetch(`/api/admin/comments/${comment.id}/restore`, {
                method: "PUT",
            });

            await invalidateCommentLists();
        } finally {
            setRestoring(false);
        }
    }

    return (
        <div
            ref={cardRef}
            id={`comment-${comment.id}`}
            className={`flex gap-2 rounded-lg transition-colors duration-700 ${
                highlighted
                    ? "bg-amber-500/15 px-2 py-1.5 ring-1 ring-amber-500/40"
                    : ""
            }`}
        >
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
                            className="flex items-center gap-1.5 font-medium text-foreground hover:underline"
                        >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-[10px] font-semibold text-foreground">
                                {comment.authorAvatarUrl ? (
                                    <img
                                        src={comment.authorAvatarUrl}
                                        alt={comment.authorName}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    comment.authorName?.[0]?.toUpperCase() ||
                                    "?"
                                )}
                            </span>
                            <span>{comment.authorName}</span>
                        </Link>

                        <span>{formatRelativeTime(comment.createdDate)}</span>

                        {!collapsed && comment.isEdited && (
                            <span className="rounded-full border border-border px-1.5 py-0.5 text-[11px]">
                                Edited
                            </span>
                        )}

                        {comment.isDeleted && (
                            <span className="rounded-full border border-destructive/40 bg-destructive/10 px-1.5 py-0.5 text-[11px] text-destructive">
                                Deleted
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        {collapsed ? (
                            isOwner ? (
                                /* Owner delete (collapsed) */
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                    aria-label="Delete comment"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    {deleting ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-3.5 w-3.5" />
                                    )}
                                </Button>
                            ) : isAdmin ? (
                                isAdminDeleted ? (
                                    /* Admin restore (collapsed) */
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={handleAdminRestore}
                                        disabled={restoring}
                                        aria-label="Restore comment"
                                        className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                    >
                                        {restoring ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <RotateCcw className="h-3.5 w-3.5" />
                                        )}
                                    </Button>
                                ) : !comment.isDeleted ? (
                                    /* Admin delete (collapsed) */
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={handleAdminDelete}
                                        disabled={deleting}
                                        aria-label="Delete comment as admin"
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        {deleting ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <Trash2 className="h-3.5 w-3.5" />
                                        )}
                                    </Button>
                                ) : null
                            ) : null
                        ) : isOwner ? (
                            <>
                                {isAdminDeleted && (
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        nativeButton={false}
                                        aria-label="Appeal comment removal"
                                        className="text-amber-600 hover:bg-amber-500/10 hover:text-amber-600"
                                        render={
                                            <Link
                                                href={`/appeals/new?type=COMMENT&targetId=${comment.id}`}
                                            />
                                        }
                                    >
                                        <ShieldAlert className="h-3 w-3" />
                                        Appeal
                                    </Button>
                                )}

                                {!comment.isDeleted && (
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
                                )}

                                {/* Owner delete button */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                    aria-label="Delete comment"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    {deleting ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-3 w-3" />
                                    )}
                                    {deleting ? "Deleting..." : "Delete"}
                                </Button>
                            </>
                        ) : isAdmin ? (
                            isAdminDeleted ? (
                                /* Admin restore button */
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={handleAdminRestore}
                                    disabled={restoring}
                                    aria-label="Restore comment"
                                    className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                >
                                    {restoring ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                        <RotateCcw className="h-3 w-3" />
                                    )}
                                    {restoring ? "Restoring..." : "Restore"}
                                </Button>
                            ) : !comment.isDeleted ? (
                                /* Admin delete button (separate from owner delete) */
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={handleAdminDelete}
                                    disabled={deleting}
                                    aria-label="Delete comment as admin"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    {deleting ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-3 w-3" />
                                    )}
                                    {deleting ? "Deleting..." : "Delete"}
                                </Button>
                            ) : null
                        ) : (
                            <ReportButton
                                endpoint={`/api/posts/${comment.postId}/comments/${comment.id}/report`}
                            />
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
                            <>
                                {isAdminDeleted && (isOwner || isAdmin) && (
                                    <p className="mt-1.5 text-xs font-medium text-destructive">
                                        [this was removed by admin]
                                    </p>
                                )}
                                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                                    {displayedBody}
                                </p>
                            </>
                        )}

                        {/* Action buttons */}
                        {!isEditing && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {/* Upvote / Downvote pill */}
                                <div
                                    className={`inline-flex items-center rounded-full border border-border bg-secondary/50 ${
                                        comment.isDeleted ? "opacity-50" : ""
                                    }`}
                                >
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        disabled={comment.isDeleted || voting}
                                        onClick={() => handleVote(1)}
                                        aria-label={
                                            currentVote === 1
                                                ? "Remove upvote"
                                                : "Upvote comment"
                                        }
                                        aria-pressed={currentVote === 1}
                                        className={`rounded-l-full rounded-r-none px-2 ${
                                            comment.isDeleted
                                                ? "cursor-not-allowed text-muted-foreground"
                                                : currentVote === 1
                                                  ? "text-orange-600 hover:text-orange-600"
                                                  : "text-foreground"
                                        }`}
                                    >
                                        <ArrowBigUp
                                            className="h-4 w-4"
                                            fill={
                                                currentVote === 1
                                                    ? "currentColor"
                                                    : "none"
                                            }
                                        />
                                        <span>{displayedLikes}</span>
                                    </Button>

                                    <span className="h-3 w-px bg-border" />

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        disabled={comment.isDeleted || voting}
                                        onClick={() => handleVote(-1)}
                                        aria-label={
                                            currentVote === -1
                                                ? "Remove downvote"
                                                : "Downvote comment"
                                        }
                                        aria-pressed={currentVote === -1}
                                        className={`rounded-r-full rounded-l-none px-1.5 ${
                                            comment.isDeleted
                                                ? "cursor-not-allowed text-muted-foreground"
                                                : currentVote === -1
                                                  ? "text-blue-600 hover:text-blue-600"
                                                  : "text-foreground"
                                        }`}
                                    >
                                        <ArrowBigDown
                                            className="h-4 w-4"
                                            fill={
                                                currentVote === -1
                                                    ? "currentColor"
                                                    : "none"
                                            }
                                        />
                                    </Button>
                                </div>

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
