"use client";

import { useState } from "react";
import CommentForm from "@/src/components/forms/CommentForm";
import CommentCard from "@/src/components/cards/CommentCard";

function addReplyToTree(list, parentId, newComment) {
    return list.map((comment) => {
        if (comment.id === parentId) {
            return {
                ...comment,
                replies: [...(comment.replies ?? []), newComment],
            };
        }

        if (comment.replies?.length > 0) {
            return {
                ...comment,
                replies: addReplyToTree(comment.replies, parentId, newComment),
            };
        }

        return comment;
    });
}

function editCommentInTree(list, commentId, newBody) {
    return list.map((comment) => {
        if (comment.id === commentId) {
            return {
                ...comment,
                body: newBody,
                isEdited: true,
            };
        }

        if (comment.replies?.length > 0) {
            return {
                ...comment,
                replies: editCommentInTree(comment.replies, commentId, newBody),
            };
        }

        return comment;
    });
}

function createInitialMockComments(postId) {
    return [
        {
            id: 101,
            body: "Clean separation between PostCard preview and full view. The vertical thread lines make nested replies so much easier to read!",
            createdDate: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
            isEdited: false,
            likes: 14,
            authorId: 2,
            authorName: "alex",
            postId,
            parentId: null,
            replies: [
                {
                    id: 102,
                    body: "Agreed! Also collapsing a thread with the minus button keeps long discussions super tidy.",
                    createdDate: new Date(
                        Date.now() - 45 * 60 * 1000,
                    ).toISOString(),
                    isEdited: true,
                    likes: 6,
                    authorId: 1,
                    authorName: "yearis",
                    postId,
                    parentId: 101,
                    replies: [
                        {
                            id: 103,
                            body: "Testing a 3rd level nested reply just to see how the indent and lines look.",
                            createdDate: new Date(
                                Date.now() - 12 * 60 * 1000,
                            ).toISOString(),
                            isEdited: false,
                            likes: 2,
                            authorId: 3,
                            authorName: "sam",
                            postId,
                            parentId: 102,
                            replies: [],
                        },
                    ],
                },
            ],
        },
        {
            id: 104,
            body: "Can't wait to see this wired up to the real Spring Boot endpoints and SSE notifications.",
            createdDate: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
            isEdited: false,
            likes: 3,
            authorId: 4,
            authorName: "maya",
            postId,
            parentId: null,
            replies: [],
        },
    ];
}

export default function CommentSection({ postId, currentUser = null }) {
    const [comments, setComments] = useState(() =>
        createInitialMockComments(postId),
    );
    const [sortBy, setSortBy] = useState("default"); // "default" | "bylikes" | "time"

    async function handleAddComment({ body, parentId }) {
        // later api will be called here
        const newComment = {
            id: Date.now(),
            body,
            createdDate: new Date().toISOString(),
            isEdited: false,
            likes: 0,
            authorId: currentUser?.id ?? 1,
            authorName: currentUser?.username ?? "you",
            postId,
            parentId,
            replies: [],
        };

        if (parentId === null) {
            setComments((prev) => [newComment, ...prev]);
        } else {
            setComments((prev) => addReplyToTree(prev, parentId, newComment));
        }
    }

    async function handleEditComment(commentId, body) {
        // later: PUT /api/posts/{postId}/comments/{commentId} with { body }
        setComments((prev) => editCommentInTree(prev, commentId, body));
    }

    return (
        <section id="comments" className="flex flex-col gap-5">
            {/* Top-level comment  (parentId = null) */}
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

            {/* Nested comment list */}
            <div className="flex flex-col gap-4">
                {comments.map((comment) => (
                    <CommentCard
                        key={comment.id}
                        comment={comment}
                        currentUser={currentUser}
                        onReply={handleAddComment}
                        onEdit={handleEditComment}
                    />
                ))}
            </div>
        </section>
    );
}
