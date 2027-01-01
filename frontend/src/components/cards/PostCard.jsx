/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
    ArrowBigUp,
    ArrowBigDown,
    MessageSquare,
    Share2,
    Pencil,
    Trash2,
    Check,
    Bookmark,
    Loader2,
    RotateCcw,
    ShieldAlert,
} from "lucide-react";
import { formatRelativeTime } from "@/src/lib/formatDate";
import { isAdminUser } from "@/src/lib/roles";
import { apiFetch } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import ReportButton from "@/src/components/buttons/ReportButton";
import { useNotif } from "@/src/components/providers/NotificationProvider";

export default function PostCard({
    post,
    currentUser = null,
    isFullView = false,
}) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { showErrorToast } = useNotif();

    // Temporary optimistic overrides cleared once the server responds
    const [optimisticVote, setOptimisticVote] = useState(null); // { userVote, likes } | null
    const [optimisticSaved, setOptimisticSaved] = useState(null); // boolean | null
    const [deleting, setDeleting] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [voting, setVoting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);

    const isOwner = currentUser?.id != null && currentUser.id === post.authorId;
    const isAdmin = isAdminUser(currentUser);
    const isAdminDeleted =
        post.isDeleted && post.content !== "[deleted by user]";
    const displayedContent =
        isAdminDeleted && !isOwner && !isAdmin
            ? "[deleted by admin]"
            : post.content;

    const currentVote =
        optimisticVote?.userVote ??
        (typeof post.userVote === "number"
            ? post.userVote
            : post.isLiked
              ? 1
              : 0);
    const displayedLikes = optimisticVote?.likes ?? post.likes;
    const isSaved = optimisticSaved ?? Boolean(post.isSaved);

    async function handleVote(direction) {
        if (post.isDeleted || voting) return;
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
                ? `/api/posts/${post.id}/like`
                : `/api/posts/${post.id}/unlike`;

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
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/posts/${post.id}`],
                }),
                queryClient.invalidateQueries({
                    queryKey: [
                        "api",
                        `/api/users/${currentUser.id}/liked-posts`,
                    ],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/global"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/recommendations"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/personal"],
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
            await apiFetch(`/api/posts/${post.id}/save`, {
                method: "POST",
            });

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/posts/${post.id}`],
                }),
                queryClient.invalidateQueries({
                    queryKey: [
                        "api",
                        `/api/users/${currentUser.id}/saved-posts`,
                    ],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/global"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/recommendations"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/personal"],
                }),
            ]);
        } catch (err) {
            showErrorToast(err?.message || "Couldn't save post.");
        } finally {
            setOptimisticSaved(null);
            setSaving(false);
        }
    }

    function invalidatePostLists() {
        const tasks = [
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/posts/${post.id}`],
            }),
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/global"],
            }),
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/recommendations"],
            }),
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/personal"],
            }),
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${post.authorId}/posts`],
            }),
        ];
        if (currentUser?.id) {
            tasks.push(
                queryClient.invalidateQueries({
                    queryKey: [
                        "api",
                        `/api/users/${currentUser.id}/liked-posts`,
                    ],
                }),
                queryClient.invalidateQueries({
                    queryKey: [
                        "api",
                        `/api/users/${currentUser.id}/saved-posts`,
                    ],
                }),
            );
        }
        return Promise.all(tasks);
    }

    // Owner delete: DELETE /api/posts/{id}
    async function handleDelete() {
        if (!currentUser || deleting) return;

        setDeleting(true);
        try {
            await apiFetch(`/api/posts/${post.id}`, {
                method: "DELETE",
            });

            await invalidatePostLists();

            if (isFullView) {
                router.replace("/");
            }
        } finally {
            setDeleting(false);
        }
    }

    // Admin delete (someone else's post): DELETE /api/admin/posts/{id}
    async function handleAdminDelete() {
        if (!isAdmin || deleting) return;

        setDeleting(true);
        try {
            await apiFetch(`/api/admin/posts/${post.id}`, {
                method: "DELETE",
            });

            await invalidatePostLists();

            if (isFullView) {
                router.replace("/");
            }
        } finally {
            setDeleting(false);
        }
    }

    // Admin restore: PUT /api/admin/posts/{id}/restore
    async function handleAdminRestore() {
        if (!isAdmin || restoring) return;

        setRestoring(true);
        try {
            await apiFetch(`/api/admin/posts/${post.id}/restore`, {
                method: "PUT",
            });

            invalidatePostLists();
        } finally {
            setRestoring(false);
        }
    }

    async function handleShare() {
        try {
            const url = `${window.location.origin}/post/${post.id}`;
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard may be unavailable in some contexts
        }
    }

    return (
        <article className="w-full rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <Link
                        href={`/profile/${post.authorId}`}
                        className="flex items-center gap-2 font-medium text-foreground hover:underline"
                    >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-[11px] font-semibold text-foreground">
                            {post.authorAvatarUrl ? (
                                <img
                                    src={post.authorAvatarUrl}
                                    alt={post.authorName}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                post.authorName?.[0]?.toUpperCase() || "?"
                            )}
                        </span>
                        <span>{post.authorName}</span>
                    </Link>

                    {post.isEdited && (
                        <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                            Edited
                        </span>
                    )}

                    {post.isDeleted && (
                        <span className="rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-xs text-destructive">
                            Deleted
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    {isOwner ? (
                        <>
                            {isAdminDeleted && (
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    nativeButton={false}
                                    aria-label="Appeal post removal"
                                    className="text-amber-600 hover:bg-amber-500/10 hover:text-amber-600"
                                    render={
                                        <Link
                                            href={`/appeals/new?type=POST&targetId=${post.id}`}
                                        />
                                    }
                                >
                                    <ShieldAlert className="h-3.5 w-3.5" />
                                    Appeal
                                </Button>
                            )}

                            {!post.isDeleted && (
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    nativeButton={false}
                                    aria-label="Edit post"
                                    render={
                                        <Link href={`/post/${post.id}/edit`} />
                                    }
                                >
                                    <Pencil className="h-3.5 w-3.5" />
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
                                aria-label="Delete post"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                                {deleting ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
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
                                aria-label="Restore post"
                                className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                            >
                                {restoring ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <RotateCcw className="h-3.5 w-3.5" />
                                )}
                                {restoring ? "Restoring..." : "Restore"}
                            </Button>
                        ) : !post.isDeleted ? (
                            /* Admin delete button (separate from owner delete) */
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={handleAdminDelete}
                                disabled={deleting}
                                aria-label="Delete post as admin"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                                {deleting ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                )}
                                {deleting ? "Deleting..." : "Delete"}
                            </Button>
                        ) : null
                    ) : (
                        <ReportButton
                            endpoint={`/api/posts/${post.id}/report`}
                        />
                    )}
                </div>
            </div>

            {/* Title row + relative created date */}
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                {isFullView ? (
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        {post.title}
                    </h1>
                ) : (
                    <Link
                        href={`/post/${post.id}`}
                        className="text-xl font-semibold tracking-tight text-foreground hover:underline"
                    >
                        {post.title}
                    </Link>
                )}

                <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(post.createdDate)}
                </span>
            </div>

            {/* Content */}
            {isAdminDeleted && (isOwner || isAdmin) && (
                <p className="mb-1 text-xs font-medium text-destructive">
                    [this was removed by admin]
                </p>
            )}
            {isFullView ? (
                <div className="mb-4 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {displayedContent}
                </div>
            ) : (
                <Link href={`/post/${post.id}`} className="mb-4 block">
                    <p className="line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                        {displayedContent}
                    </p>
                </Link>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
                {/* Upvote / Downvote pill */}
                <div
                    className={`inline-flex items-center rounded-full border border-border bg-secondary/50 ${
                        post.isDeleted ? "opacity-50" : ""
                    }`}
                >
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={post.isDeleted || voting}
                        onClick={() => handleVote(1)}
                        aria-label={
                            currentVote === 1 ? "Remove upvote" : "Upvote post"
                        }
                        aria-pressed={currentVote === 1}
                        className={`rounded-l-full rounded-r-none px-3 ${
                            post.isDeleted
                                ? "cursor-not-allowed text-muted-foreground"
                                : currentVote === 1
                                  ? "text-orange-600 hover:text-orange-600"
                                  : "text-foreground"
                        }`}
                    >
                        <ArrowBigUp
                            className="h-5 w-5"
                            fill={currentVote === 1 ? "currentColor" : "none"}
                        />
                        <span>{displayedLikes}</span>
                    </Button>

                    <span className="h-4 w-px bg-border" />

                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={post.isDeleted || voting}
                        onClick={() => handleVote(-1)}
                        aria-label={
                            currentVote === -1
                                ? "Remove downvote"
                                : "Downvote post"
                        }
                        aria-pressed={currentVote === -1}
                        className={`rounded-r-full rounded-l-none px-2.5 ${
                            post.isDeleted
                                ? "cursor-not-allowed text-muted-foreground"
                                : currentVote === -1
                                  ? "text-blue-600 hover:text-blue-600"
                                  : "text-foreground"
                        }`}
                    >
                        <ArrowBigDown
                            className="h-5 w-5"
                            fill={currentVote === -1 ? "currentColor" : "none"}
                        />
                    </Button>
                </div>

                {/* Comments button */}
                <Link
                    href={`/post/${post.id}#comments`}
                    className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-3 text-[0.8rem] font-medium text-foreground transition-colors hover:bg-muted"
                >
                    <MessageSquare className="h-4 w-4" />
                    <span>{post.commentsCount ?? 0}</span>
                </Link>

                {/* Save button */}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleToggleSave}
                    aria-label={isSaved ? "Unsave post" : "Save post"}
                    aria-pressed={isSaved}
                    className={`rounded-full px-3 ${
                        isSaved ? "text-primary" : "text-foreground"
                    }`}
                >
                    <Bookmark
                        className="h-4 w-4"
                        fill={isSaved ? "currentColor" : "none"}
                    />
                    <span>{isSaved ? "Saved" : "Save"}</span>
                </Button>

                {/* Share button */}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleShare}
                    className="rounded-full px-3"
                >
                    {copied ? (
                        <>
                            <Check className="h-4 w-4" />
                            <span>Copied</span>
                        </>
                    ) : (
                        <>
                            <Share2 className="h-4 w-4" />
                            <span>Share</span>
                        </>
                    )}
                </Button>
            </div>
        </article>
    );
}
