"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { apiFetch } from "@/src/lib/api";

const APPEAL_LABELS = {
    USER_BAN: "Account ban",
    POST: "Removed post",
    COMMENT: "Removed comment",
};

function NewAppealContent() {
    const searchParams = useSearchParams();
    const type = searchParams.get("type");
    const targetIdParam = searchParams.get("targetId") ?? "";

    const { currentUser, loading: authLoading } = useAuth();
    const queryClient = useQueryClient();

    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    if (authLoading) {
        return <Spinner label="Loading appeal form..." className="py-16" />;
    }

    if (!currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-8">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Submit an appeal
                </h1>
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    Please log in to submit an appeal.
                </p>
            </section>
        );
    }

    const isValidType = type === "USER_BAN" || type === "POST" || type === "COMMENT";
    const parsedTargetId = Number(targetIdParam);
    const hasValidTarget =
        type === "USER_BAN"
            ? true
            : targetIdParam.trim().length > 0 &&
              Number.isInteger(parsedTargetId) &&
              parsedTargetId > 0;

    if (!isValidType || !hasValidTarget) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-8">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Invalid appeal link
                </h1>
                <p className="text-sm text-muted-foreground">
                    Appeals can only be opened from a ban notice or a deleted
                    post or comment.
                </p>
                <div>
                    <Link
                        href="/appeals"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to notices</span>
                    </Link>
                </div>
            </section>
        );
    }

    const canSubmit = reason.trim().length > 0 && reason.trim().length <= 500;

    async function handleSubmit(e) {
        e.preventDefault();
        if (!canSubmit || submitting) return;

        setError("");
        setSuccess("");
        setSubmitting(true);

        try {
            if (type === "USER_BAN") {
                await apiFetch("/api/appeals", {
                    method: "POST",
                    body: {
                        targetType: "USER_BAN",
                        targetId: Number(currentUser.id),
                        reason: reason.trim(),
                    },
                });
            } else if (type === "POST") {
                await apiFetch(`/api/appeals/posts/${parsedTargetId}`, {
                    method: "POST",
                    body: { reason: reason.trim() },
                });
            } else {
                await apiFetch(`/api/appeals/comments/${parsedTargetId}`, {
                    method: "POST",
                    body: { reason: reason.trim() },
                });
            }

            setReason("");
            setSuccess("Your appeal has been submitted for review.");
            queryClient.invalidateQueries({ queryKey: ["api", "/api/appeals/me"] });
        } catch (err) {
            setError(err.message || "Failed to submit appeal.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-6 w-6 text-foreground" />
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Submit an appeal
                    </h1>
                </div>

                <Link
                    href="/appeals?tab=appeals"
                    className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    View past appeals
                </Link>
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium text-muted-foreground">
                        Appealing:
                    </span>
                    <span className="rounded-full border border-border bg-secondary px-3 py-0.5 text-xs font-medium text-foreground">
                        {APPEAL_LABELS[type]}
                        {type !== "USER_BAN" ? ` #${parsedTargetId}` : ""}
                    </span>
                </div>

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="appeal-reason"
                        className="text-sm font-medium text-foreground"
                    >
                        Why should this decision be reviewed?
                    </label>
                    <textarea
                        id="appeal-reason"
                        rows={4}
                        maxLength={500}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Explain clearly why this action should be reconsidered..."
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <span className="self-end text-xs text-muted-foreground">
                        {reason.length}/500
                    </span>
                </div>

                {error && (
                    <p
                        role="alert"
                        className="text-xs font-medium text-destructive"
                    >
                        {error}
                    </p>
                )}

                {success && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <span>{success}</span>
                        <Link
                            href="/appeals?tab=appeals"
                            className="underline hover:opacity-80"
                        >
                            View past appeals
                        </Link>
                    </div>
                )}

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={!canSubmit || submitting}
                        className="h-9 rounded-full px-6"
                    >
                        {submitting && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>
                            {submitting ? "Submitting..." : "Submit appeal"}
                        </span>
                    </Button>
                </div>
            </form>
        </section>
    );
}

export default function NewAppealPage() {
    return (
        <Suspense
            fallback={
                <Spinner label="Loading appeal form..." className="py-16" />
            }
        >
            <NewAppealContent />
        </Suspense>
    );
}
