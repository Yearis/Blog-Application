"use client";

import { useState } from "react";
import Link from "next/link";
import {
    Minus,
    Plus,
    Trash2,
    Pencil,
    Flag,
    ArrowBigUp,
    ArrowBigDown,
    MessageSquare,
    Bookmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/src/lib/formatDate";
import CommentForm from "@/src/components/forms/CommentForm";

export default function CommentCard({
    comment,
    currentUser = null,
    onReply,
    onEdit,
}) {
    const [collapsed, setCollapsed] = useState(false);
    const [vote, setVote] = useState(null); // "up" | "down" | null
    const [saved, setSaved] = useState(false);
    const [replyOpen, setReplyOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const isOwner =
        currentUser?.id != null && currentUser.id === comment.authorId;

    const displayedLikes =
        comment.likes + (vote === "up" ? 1 : vote === "down" ? -1 : 0);

    const replies = comment.replies ?? [];

    function handleUpvote() {
        setVote((prev) => (prev === "up" ? null : "up"));
    }

    function handleDownvote() {
        setVote((prev) => (prev === "down" ? null : "down"));
    }

    async function handleReplySubmit({ body, parentId }) {
        await onReply?.({ body, parentId });
        setReplyOpen(false);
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

                {/* vertical bar  */}
                {!collapsed && replies.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setCollapsed(true)}
                        aria-label="Collapse thread"
                        className="mt-1 w-4 flex-1 cursor-pointer group flex justify-center"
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
                                // delete btn for when cmt is collapsed
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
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
                                    aria-label="Delete comment"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <Trash2 className="h-3 w-3" />
                                    Delete
                                </Button>
                            </>
                        ) : (
                            // when not owner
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
                                    onSubmitComment={async ({ body }) => {
                                        await onEdit?.(comment.id, body);
                                        setIsEditing(false);
                                    }}
                                />
                            </div>
                        ) : (
                            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                                {comment.body}
                            </p>
                        )}

                        {/* buttons */}
                        {!isEditing && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <div className="inline-flex items-center rounded-full border border-border bg-secondary/50">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        onClick={handleUpvote}
                                        aria-label="Upvote comment"
                                        aria-pressed={vote === "up"}
                                        className={`rounded-l-full rounded-r-none px-2 ${
                                            vote === "up"
                                                ? "text-orange-600 hover:text-orange-600"
                                                : "text-foreground"
                                        }`}
                                    >
                                        <ArrowBigUp
                                            className="h-4 w-4"
                                            fill={
                                                vote === "up"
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
                                        onClick={handleDownvote}
                                        aria-label="Downvote comment"
                                        aria-pressed={vote === "down"}
                                        className={`rounded-r-full rounded-l-none px-1.5 ${
                                            vote === "down"
                                                ? "text-blue-600 hover:text-blue-600"
                                                : "text-foreground"
                                        }`}
                                    >
                                        <ArrowBigDown
                                            className="h-4 w-4"
                                            fill={
                                                vote === "down"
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
                                    onClick={() => setSaved((prev) => !prev)}
                                    aria-label={
                                        saved
                                            ? "Unsave comment"
                                            : "Save comment"
                                    }
                                    aria-pressed={saved}
                                    className={`rounded-full ${
                                        saved
                                            ? "text-primary"
                                            : "text-foreground"
                                    }`}
                                >
                                    <Bookmark
                                        className="h-3.5 w-3.5"
                                        fill={saved ? "currentColor" : "none"}
                                    />
                                    <span>{saved ? "Saved" : "Save"}</span>
                                </Button>
                            </div>
                        )}

                        {/* reply form for cmt */}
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

                        {/* Nested child replies */}
                        {replies.length > 0 && (
                            <div className="mt-3 flex flex-col gap-3">
                                {replies.map((reply) => (
                                    <CommentCard
                                        key={reply.id}
                                        comment={reply}
                                        currentUser={currentUser}
                                        onReply={onReply}
                                        onEdit={onEdit}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
