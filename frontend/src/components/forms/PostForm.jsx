"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function parseValidationMessage(message = "") {
    const fields = {};

    for (const part of message.split(";")) {
        const idx = part.indexOf(":");

        if (idx === -1) continue;

        const field = part.slice(0, idx).trim();

        const msg = part.slice(idx + 1).trim();

        if (field && msg) {
            fields[field] = msg;
        }
    }
    return fields;
}

function getTitleError(value) {
    const trimmed = value.trim();
    if (!trimmed) return "Title cannot be empty";
    if (trimmed.length < 10)
        return "Title must be between 10 and 50 characters";
    return "";
}

function getContentError(value) {
    const trimmed = value.trim();
    if (!trimmed) return "Content cannot be empty";
    if (trimmed.length < 20)
        return "Content must be between 20 and 5000 characters";
    return "";
}

export default function PostForm({
    isEditing = false,
    initialTitle = "",
    initialContent = "",
}) {
    const [title, setTitle] = useState(initialTitle ?? "");
    const [content, setContent] = useState(initialContent ?? "");
    const [touched, setTouched] = useState({ title: false, content: false });
    // const [serverError, setServerError] = useState({});
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [submitting, setSubmitting] = useState(false);

    const titleError = !isEditing && touched.title ? getTitleError(title) : "";

    const contentError = touched.content ? getContentError(content) : "";

    const hasChanges = content.trim() !== initialContent.trim();

    const available = isEditing
        ? content.trim().length >= 20 && hasChanges
        : title.trim().length >= 10 && content.trim().length >= 20;

    function handleSubmit(e) {
        e.preventDefault();
    }

    return (
        <section className="mx-auto w-full max-w-2xl px-4 py-8">
            <h1 className="mb-6 text-2xl font-semibold tracking-tight text-foreground">
                {isEditing ? "Edit post" : "Create post"}
            </h1>

            <form noValidate className="flex flex-col gap-5">
                {/* Title field */}
                <div className="flex flex-col gap-1.5">
                    <div
                        className={`rounded-2xl border bg-card px-4 py-3 transition-colors focus-within:ring-2 ${
                            titleError
                                ? "border-destructive focus-within:border-destructive focus-within:ring-destructive/20"
                                : "border-border focus-within:border-ring focus-within:ring-ring/30"
                        }`}
                    >
                        {isEditing ? (
                            <p className="text-base font-medium text-foreground opacity-80">
                                {title}
                            </p>
                        ) : (
                            <input
                                name="title"
                                value={title}
                                minLength={10}
                                maxLength={50}
                                required
                                placeholder="Title*"
                                aria-invalid={Boolean(titleError)}
                                onChange={(e) => {
                                    setTitle(e.target.value);
                                }}
                                onBlur={() =>
                                    setTouched((prev) => ({
                                        ...prev,
                                        title: true,
                                    }))
                                }
                                className="w-full bg-transparent text-base font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
                            />
                        )}
                    </div>

                    {!isEditing && (
                        <div className="flex items-start justify-between gap-2 px-1">
                            <div className="flex flex-col gap-0.5 text-xs">
                                {titleError && (
                                    <p
                                        role="alert"
                                        className="text-destructive"
                                    >
                                        {titleError}
                                    </p>
                                )}
                                {title.length >= 50 && (
                                    <p className="text-muted-foreground">
                                        You&apos;ve reached the 50 character
                                        limit
                                    </p>
                                )}
                            </div>
                            <span className="shrink-0 text-xs text-muted-foreground">
                                {title.length}/50
                            </span>
                        </div>
                    )}
                </div>

                {/* Body field */}
                <div className="flex flex-col gap-1.5">
                    <div
                        className={`rounded-2xl border bg-card p-4 transition-colors focus-within:ring-2 ${
                            contentError
                                ? "border-destructive focus-within:border-destructive focus-within:ring-destructive/20"
                                : "border-border focus-within:border-ring focus-within:ring-ring/30"
                        }`}
                    >
                        <textarea
                            name="content"
                            value={content}
                            minLength={20}
                            maxLength={5000}
                            rows={10}
                            required
                            placeholder="Body text*"
                            aria-invalid={Boolean(contentError)}
                            onChange={(e) => {
                                setContent(e.target.value);
                            }}
                            onBlur={() =>
                                setTouched((prev) => ({
                                    ...prev,
                                    content: true,
                                }))
                            }
                            className="w-full resize-y bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
                        />
                    </div>

                    <div className="flex items-start justify-between gap-2 px-1">
                        <div className="flex flex-col gap-0.5 text-xs">
                            {contentError && (
                                <p role="alert" className="text-destructive">
                                    {contentError}
                                </p>
                            )}
                            {content.length >= 5000 && (
                                <p className="text-muted-foreground">
                                    You&apos;ve reached the 5000 character limit
                                </p>
                            )}
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                            {content.length}/5000
                        </span>
                    </div>
                </div>

                {/* for any server error it shows up here when we click post button */}
                {/* {} */}

                {/* Actions */}
                <div className="flex items-center justify-end pt-1">
                    <Button
                        type="button"
                        disabled={!available || submitting}
                        onClick={handleSubmit}
                        className="h-9 rounded-full px-6"
                    >
                        {submitting
                            ? isEditing
                                ? "Saving..."
                                : "Posting..."
                            : isEditing
                              ? "Save"
                              : "Post"}
                    </Button>
                </div>
            </form>
        </section>
    );
}
