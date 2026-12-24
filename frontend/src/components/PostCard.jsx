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
} from "lucide-react";
import { formatRelativeTime } from "@/src/lib/formatDate";

export default function PostCard({
    post,
    currentUser = null,
    isFullView = false,
}) {
    //  local state until backend APIs are wired up
    const [vote, setVote] = useState(null); // "up" | "down" | null
    const [copied, setCopied] = useState(false);

    const isOwner = currentUser?.id === post.authorId;

    const displayedLikes =
        post.likes + (vote === "up" ? 1 : vote === "down" ? -1 : 0);

    function handleUpvote() {
        setVote((prev) => (prev === "up" ? null : "up"));
    }

    function handleDownvote() {
        setVote((prev) => (prev === "down" ? null : "down"));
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
                        href={`/users/${post.authorId}`}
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
                            <button
                                type="button"
                                aria-label="Edit post"
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                            </button>
                            <button
                                type="button"
                                aria-label="Delete post"
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-destructive hover:bg-destructive/10"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            aria-label="Report post"
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
                        >
                            <Flag className="h-3.5 w-3.5" />
                            Report
                        </button>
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
                    <button
                        type="button"
                        onClick={handleUpvote}
                        aria-label="Upvote"
                        aria-pressed={vote === "up"}
                        className={`inline-flex items-center gap-1 rounded-l-full px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent ${
                            vote === "up"
                                ? "text-orange-600"
                                : "text-foreground"
                        }`}
                    >
                        <ArrowBigUp
                            className="h-5 w-5"
                            fill={vote === "up" ? "currentColor" : "none"}
                        />
                        <span>{displayedLikes}</span>
                    </button>

                    <span className="h-4 w-px bg-border" />

                    <button
                        type="button"
                        onClick={handleDownvote}
                        aria-label="Downvote"
                        aria-pressed={vote === "down"}
                        className={`inline-flex items-center rounded-r-full px-2.5 py-1.5 transition-colors hover:bg-accent ${
                            vote === "down"
                                ? "text-blue-600"
                                : "text-foreground"
                        }`}
                    >
                        <ArrowBigDown
                            className="h-5 w-5"
                            fill={vote === "down" ? "currentColor" : "none"}
                        />
                    </button>
                </div>

                {/* Comments button */}
                <Link
                    href={`/post/${post.id}#comments`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                    <MessageSquare className="h-4 w-4" />
                    <span>{post.commentsCount ?? 0}</span>
                </Link>

                {/* Share button */}
                <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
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
                </button>
            </div>
        </article>
    );
}
