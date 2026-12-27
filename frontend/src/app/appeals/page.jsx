"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";
import { apiFetch } from "@/src/lib/api";
import { formatRelativeTime } from "@/src/lib/formatDate";

const TARGET_TYPES = [
    { value: "USER_BAN", label: "Account ban" },
    { value: "POST", label: "Deleted post" },
    { value: "COMMENT", label: "Deleted comment" },
];

const STATUS_STYLES = {
    PENDING:
        "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    APPROVED:
        "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    REJECTED: "border-destructive/40 bg-destructive/10 text-destructive",
};

function AppealsContent() {
    const searchParams = useSearchParams();
    const initialType = searchParams.get("type");
    const initialTargetId = searchParams.get("targetId") ?? "";

    const validInitialType = TARGET_TYPES.some((t) => t.value === initialType)
        ? initialType
        : "USER_BAN";

    const { currentUser, loading: authLoading } = useAuth();
    const queryClient = useQueryClient();

    const [targetType, setTargetType] = useState(validInitialType);
    const [targetId, setTargetId] = useState(initialTargetId);
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const {
        data: myAppeals,
        loading: appealsLoading,
        error: appealsError,
    } = useApiData("/api/appeals/me", {
        initialData: [],
        enabled: !authLoading && Boolean(currentUser),
    });

    if (authLoading) {
        return <Spinner label="Loading appeals..." className="py-16" />;
    }

    if (!currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-8">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Appeals
                </h1>
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    Please log in to submit or view your appeals.
                </p>
            </section>
        );
    }

    const effectiveTargetId =
        targetType === "USER_BAN" ? String(currentUser.id) : targetId.trim();
    const canSubmit =
        effectiveTargetId.length > 0 &&
        Number.isFinite(Number(effectiveTargetId)) &&
        reason.trim().length > 0 &&
        reason.trim().length <= 500;

    async function handleSubmit(e) {
        e.preventDefault();
        if (!canSubmit || submitting) return;

        setError("");
        setSuccess("");
        setSubmitting(true);
        try {
            await apiFetch("/api/appeals", {
                method: "POST",
                body: {
                    targetType,
                    targetId: Number(effectiveTargetId),
                    reason: reason.trim(),
                },
            });

            setReason("");
            if (targetType !== "USER_BAN") setTargetId("");
            setSuccess("Appeal submitted. An administrator will review it.");

            await queryClient.invalidateQueries({
                queryKey: ["api", "/api/appeals/me"],
            });
        } catch (err) {
            setError(err?.message || "Could not submit appeal.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Appeals
                </h1>
                <p className="text-sm text-muted-foreground">
                    Submit an appeal for a moderation action or track your past
                    appeals.
                </p>
            </div>

            {/* Submit appeal form */}
            <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
                <h2 className="text-lg font-semibold text-foreground">
                    Submit an appeal
                </h2>

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="appeal-target-type"
                        className="text-sm font-medium text-foreground"
                    >
                        What are you appealing?
                    </label>
                    <select
                        id="appeal-target-type"
                        value={targetType}
                        onChange={(e) => {
                            setTargetType(e.target.value);
                            setError("");
                            setSuccess("");
                        }}
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                    >
                        {TARGET_TYPES.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                {targetType !== "USER_BAN" && (
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="appeal-target-id"
                            className="text-sm font-medium text-foreground"
                        >
                            {targetType === "POST" ? "Post ID" : "Comment ID"}
                        </label>
                        <input
                            id="appeal-target-id"
                            type="number"
                            min={1}
                            value={targetId}
                            onChange={(e) => {
                                setTargetId(e.target.value);
                                setError("");
                                setSuccess("");
                            }}
                            placeholder="Enter numeric ID"
                            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                        />
                    </div>
                )}

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="appeal-reason"
                        className="text-sm font-medium text-foreground"
                    >
                        Reason
                    </label>
                    <textarea
                        id="appeal-reason"
                        rows={4}
                        maxLength={500}
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value);
                            setError("");
                            setSuccess("");
                        }}
                        placeholder="Explain why you believe this action should be reviewed..."
                        className="w-full resize-y rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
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
                    <p className="text-xs font-medium text-emerald-600">
                        {success}
                    </p>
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

            {/* My appeals list */}
            <div className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-foreground">
                    My appeals
                </h2>

                {appealsError && (
                    <p
                        role="alert"
                        className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                    >
                        {appealsError}
                    </p>
                )}

                {appealsLoading && (
                    <Spinner label="Loading your appeals..." className="py-6" />
                )}

                {!appealsLoading && !appealsError && myAppeals.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                        You haven&apos;t submitted any appeals yet.
                    </div>
                )}

                {!appealsLoading && myAppeals.length > 0 && (
                    <div className="flex flex-col gap-3">
                        {myAppeals.map((appeal) => (
                            <div
                                key={appeal.id}
                                className="rounded-xl border border-border bg-card p-4 shadow-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <span className="font-semibold text-foreground">
                                            {appeal.targetType} #{appeal.targetId}
                                        </span>
                                        <span>
                                            {formatRelativeTime(
                                                appeal.createdDate,
                                            )}
                                        </span>
                                    </div>

                                    <span
                                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                            STATUS_STYLES[appeal.status] ??
                                            "border-border bg-secondary text-foreground"
                                        }`}
                                    >
                                        {appeal.status}
                                    </span>
                                </div>

                                <p className="mt-2 whitespace-pre-line text-sm text-foreground/90">
                                    {appeal.reason}
                                </p>

                                {appeal.adminResponse && (
                                    <div className="mt-3 rounded-lg border border-border bg-secondary/40 p-3">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            Admin response
                                            {appeal.reviewedByName
                                                ? ` · ${appeal.reviewedByName}`
                                                : ""}
                                        </p>
                                        <p className="mt-1 whitespace-pre-line text-sm text-foreground">
                                            {appeal.adminResponse}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default function AppealsPage() {
    return (
        <Suspense
            fallback={<Spinner label="Loading appeals..." className="py-16" />}
        >
            <AppealsContent />
        </Suspense>
    );
}
