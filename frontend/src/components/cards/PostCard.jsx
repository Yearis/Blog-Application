"use client";

import { useState } from "react";
import Link from "next/link";
import {
    ArrowBigUp,
    ArrowBigDown,
    MessageSquare,
    Share2,
    Pencil,
    Trash2,
    Flag,
    Check,
    Bookmark,
} from "lucide-react";
import { formatRelativeTime } from "@/src/lib/formatDate";
import { Button } from "@/components/ui/button";

export default function PostCard({
    post,
    currentUser = null,
    isFullView = false,
}) {
    //  local state until backend APIs are wired up
    const [vote, setVote] = useState(null); // "up" | "down" | null
    const [saved, setSaved] = useState(false);
    const [copied, setCopied] = useState(false);

    const isOwner = currentUser?.id != null && currentUser.id === post.authorId;

    const displayedLikes =
        post.likes + (vote === "up" ? 1 : vote === "down" ? -1 : 0);

    function handleUpvote() {
        setVote((prev) => (prev === "up" ? null : "up"));
    }

    function handleDownvote() {
        setVote((prev) => (prev === "down" ? null : "down"));
    }

    function handleSave() {
        setSaved((prev) => !prev);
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
                                aria-label="Delete post"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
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
                <Link href={`/post/${post.id}`} className="block mb-4">
                    <p className="line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                        {post.content}
                    </p>
                </Link>
            )}

            {/* vote Buttons */}
            <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-full border border-border bg-secondary/50">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleUpvote}
                        aria-label="Upvote"
                        aria-pressed={vote === "up"}
                        className={`rounded-l-full rounded-r-none px-3 ${
                            vote === "up"
                                ? "text-orange-600 hover:text-orange-600"
                                : "text-foreground"
                        }`}
                    >
                        <ArrowBigUp
                            className="h-5 w-5"
                            fill={vote === "up" ? "currentColor" : "none"}
                        />
                        <span>{displayedLikes}</span>
                    </Button>

                    <span className="h-4 w-px bg-border" />

                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleDownvote}
                        aria-label="Downvote"
                        aria-pressed={vote === "down"}
                        className={`rounded-r-full rounded-l-none px-2.5 ${
                            vote === "down"
                                ? "text-blue-600 hover:text-blue-600"
                                : "text-foreground"
                        }`}
                    >
                        <ArrowBigDown
                            className="h-5 w-5"
                            fill={vote === "down" ? "currentColor" : "none"}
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
                    onClick={handleSave}
                    aria-label={saved ? "Unsave post" : "Save post"}
                    aria-pressed={saved}
                    className={`rounded-full px-3 ${
                        saved ? "text-primary" : "text-foreground"
                    }`}
                >
                    <Bookmark
                        className="h-4 w-4"
                        fill={saved ? "currentColor" : "none"}
                    />
                    <span>{saved ? "Saved" : "Save"}</span>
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
