"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function CommentForm({
    parentId = null,
    placeholder = "Write a comment...",
    onSubmitComment,
    onCancel = null,
    isEditing = false,
    initialBody = "",
}) {
    const [body, setBody] = useState(initialBody ?? "");
    const [submitting, setSubmitting] = useState(false);

    const hasText = body.trim().length > 0;
    const isValid = body.trim().length >= 2 && body.trim().length <= 1000;

    const hasChanges = body.trim() !== initialBody.trim();

    async function handlePost() {
        if (!isValid || submitting || (isEditing && !hasChanges)) return;

        setSubmitting(true);
        try {
            // Later: POST /api/posts/{postId}/comments with { body: body.trim(), parentId }
            await onSubmitComment?.({
                body: body.trim(),
                parentId,
            });

            if (!isEditing) setBody("");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="w-full rounded-xl border border-border bg-card p-3">
            <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={parentId === null ? 3 : 2}
                maxLength={1000}
                placeholder={placeholder}
                className="w-full resize-y bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />

            {(hasText || onCancel) && (
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
                    <span className="text-xs text-muted-foreground">
                        {body.length}/1000
                    </span>

                    <div className="flex items-center gap-2">
                        {onCancel && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={onCancel}
                                disabled={submitting}
                            >
                                Cancel
                            </Button>
                        )}

                        {hasText && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={handlePost}
                                disabled={
                                    !isValid ||
                                    submitting ||
                                    (isEditing && !hasChanges)
                                }
                            >
                                {submitting
                                    ? isEditing
                                        ? "Saving..."
                                        : "Posting..."
                                    : isEditing
                                      ? "Save"
                                      : "Post"}
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
