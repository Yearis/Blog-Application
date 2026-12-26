"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
    ArrowBigUp,
    MessageSquare,
    Share2,
    Pencil,
    Trash2,
    Flag,
    Check,
    Bookmark,
} from "lucide-react";
import { formatRelativeTime } from "@/src/lib/formatDate";
import { apiFetch } from "@/src/lib/api";
import { Button } from "@/components/ui/button";

export default function PostCard({
    post,
    currentUser = null,
    isFullView = false,
}) {
    const router = useRouter();
    const queryClient = useQueryClient();

    // Temporary optimistic overrides cleared once the server responds
    const [optimisticLike, setOptimisticLike] = useState(null); // { isLiked, likes } | null
    const [optimisticSaved, setOptimisticSaved] = useState(null); // boolean | null
    const [deleting, setDeleting] = useState(false);
    const [copied, setCopied] = useState(false);

    const isOwner =
        currentUser?.id != null && currentUser.id === post.authorId;

    const isLiked = optimisticLike?.isLiked ?? Boolean(post.isLiked);
    const displayedLikes = optimisticLike?.likes ?? post.likes;
    const isSaved = optimisticSaved ?? Boolean(post.isSaved);

    async function handleToggleLike() {
        if (!currentUser) {
            router.push("/login");
            return;
        }

        const nextLiked = !isLiked;
        const nextLikes = Math.max(0, displayedLikes + (nextLiked ? 1 : -1));

        setOptimisticLike({ isLiked: nextLiked, likes: nextLikes });

        try {
            const res = await apiFetch(`/api/posts/${post.id}/like`, {
                method: "POST",
            });

            // Sync with authoritative LikeResponse { isLiked, likes }
            if (res && typeof res.likes === "number") {
                setOptimisticLike({
                    isLiked: Boolean(res.isLiked),
                    likes: res.likes,
                });
            }

            await queryClient.invalidateQueries({
                queryKey: ["api", `/api/posts/${post.id}`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser.id}/liked-posts`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/global"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/recommendations"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/personal"],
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
            await apiFetch(`/api/posts/${post.id}/save`, {
                method: "POST",
            });

            await queryClient.invalidateQueries({
                queryKey: ["api", `/api/posts/${post.id}`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser.id}/saved-posts`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/global"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/recommendations"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/personal"],
            });
        } finally {
            setOptimisticSaved(null);
        }
    }

    async function handleDelete() {
        if (!currentUser || deleting) return;
        if (!window.confirm("Delete this post?")) return;

        setDeleting(true);
        try {
            await apiFetch(`/api/posts/${post.id}`, {
                method: "DELETE",
            });

            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/global"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/recommendations"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/feed/personal"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser.id}/posts`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser.id}/liked-posts`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser.id}/saved-posts`],
            });

            if (isFullView) {
                router.replace("/");
            }
        } finally {
            setDeleting(false);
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
                        className="font-medium text-foreground hover:underline"
                    >
                        {post.authorName}
                    </Link>

                    {post.isEdited && (
                        <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                            Edited
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    {isOwner ? (
                        <>
                            <Button
                                variant="ghost"
                                size="xs"
                                aria-label="Edit post"
                                render={<Link href={`/post/${post.id}/edit`} />}
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={handleDelete}
                                disabled={deleting}
                                aria-label="Delete post"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                {deleting ? "Deleting..." : "Delete"}
                            </Button>
                        </>
                    ) : (
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            aria-label="Report post"
                        >
                            <Flag className="h-3.5 w-3.5" />
                            Report
                        </Button>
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
            {isFullView ? (
                <div className="mb-4 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {post.content}
                </div>
            ) : (
                <Link href={`/post/${post.id}`} className="mb-4 block">
                    <p className="line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                        {post.content}
                    </p>
                </Link>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
                {/* Single Like toggle button */}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleToggleLike}
                    aria-label={isLiked ? "Unlike post" : "Like post"}
                    aria-pressed={isLiked}
                    className={`rounded-full px-3 ${
                        isLiked
                            ? "border-orange-500/40 bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 hover:text-orange-600"
                            : "text-foreground"
                    }`}
                >
                    <ArrowBigUp
                        className="h-5 w-5"
                        fill={isLiked ? "currentColor" : "none"}
                    />
                    <span>{displayedLikes}</span>
                </Button>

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
