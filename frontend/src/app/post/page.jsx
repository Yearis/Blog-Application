"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";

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

export default function CreatePost() {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [touched, setTouched] = useState({ title: false, content: false });
    // const [serverError, setServerError] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const titleError = touched.title ? getTitleError(title) : "";

    const contentError = touched.content ? getContentError(content) : "";

    const available = title.trim().length >= 10 && content.trim().length >= 20;

    function handleSubmit(e) {
        e.preventDefault();
    }

    return (
        <form noValidate>
            <input
                name="title"
                value={title}
                minLength={10}
                maxLength={50}
                required
                placeholder="Title*"
                // aria-invalid={Boolean(errors.title)}
                onChange={(e) => {
                    setTitle(e.target.value);
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
            />
            {title.length >= 50 && (
                <p>You&apos;ve reached the 50 character limit</p>
            )}
            {titleError && <p role="alert">{titleError}</p>}

            <textarea
                name="content"
                value={content}
                minLength={20}
                maxLength={5000}
                rows={6}
                required
                placeholder="Body text"
                // aria-invalid={Boolean(errors.content)}
                onChange={(e) => {
                    setContent(e.target.value);
                }}
                onBlur={() =>
                    setTouched((prev) => ({ ...prev, content: true }))
                }
            />
            {content.length >= 5000 && (
                <p>You&apos;ve reached the 5000 character limit</p>
            )}
            {contentError && <p role="alert">{contentError}</p>}

            {/* for any server error it shows up here when we click post button */}
            {/* {} */}

            <Button
                type="button"
                disabled={!available || submitting}
                onClick={handleSubmit}
            >
                {submitting ? "Posting..." : "Post"}
            </Button>
        </form>
    );
}
