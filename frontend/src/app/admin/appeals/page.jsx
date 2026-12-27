"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Scale, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";
import { apiFetch } from "@/src/lib/api";
import { formatRelativeTime } from "@/src/lib/formatDate";

const STATUS_TABS = [
    { id: "PENDING", label: "Pending" },
    { id: "RESOLVED", label: "Resolved" },
    { id: "APPROVED", label: "Approved" },
    { id: "REJECTED", label: "Rejected" },
    { id: "ALL", label: "All" },
];

const STATUS_STYLES = {
    PENDING:
        "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    APPROVED:
        "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    REJECTED: "border-destructive/40 bg-destructive/10 text-destructive",
};

export default function AdminAppealsPage() {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [responses, setResponses] = useState({});
    const [reviewingKey, setReviewingKey] = useState(null);
    const [actionError, setActionError] = useState("");

    const endpoint =
        statusFilter === "ALL"
            ? "/api/admin/appeals/all"
            : statusFilter === "PENDING"
              ? "/api/admin/appeals"
              : "/api/admin/appeals/resolved";

    const {
        data: appeals,
        loading,
        error,
    } = useApiData(endpoint, { initialData: [] });

    const filteredAppeals = useMemo(() => {
        const list = Array.isArray(appeals) ? appeals : [];
        if (statusFilter === "APPROVED" || statusFilter === "REJECTED") {
            return list.filter((appeal) => appeal.status === statusFilter);
        }
        return list;
    }, [appeals, statusFilter]);

    async function handleReview(appealId, status) {
        setActionError("");
        setReviewingKey(`${appealId}-${status}`);
        try {
            await apiFetch(`/api/admin/appeals/${appealId}/review`, {
                method: "PATCH",
                body: {
                    status,
                    adminResponse: (responses[appealId] || "").trim(),
                },
            });
            setResponses((prev) => {
                const next = { ...prev };
                delete next[appealId];
                return next;
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/appeals"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/appeals/resolved"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/appeals/all"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/stats"],
            });
        } catch (err) {
            setActionError(err.message || "Failed to review appeal.");
        } finally {
            setReviewingKey(null);
        }
    }

    function getTargetHref(appeal) {
        if (appeal.targetType === "USER_BAN") {
            return `/profile/${appeal.targetId}`;
        }
        if (appeal.targetType === "POST") {
            return `/post/${appeal.targetId}`;
        }
        return null;
    }

    return (
        <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <div className="flex items-center gap-2.5">
                <Scale className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Appeals
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Review ban and content removal appeals. Approving
                        automatically unbans or restores the target.
                    </p>
                </div>
            </div>

            <div className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-secondary/50 p-1">
                {STATUS_TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                            statusFilter === tab.id
                                ? "bg-card text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {(error || actionError) && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {actionError || error}
                </p>
            )}

            {loading ? (
                <Spinner label="Loading appeals..." className="py-8" />
            ) : filteredAppeals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No {statusFilter === "ALL" ? "" : statusFilter.toLowerCase()}{" "}
                    appeals found.
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {filteredAppeals.map((appeal) => {
                        const targetHref = getTargetHref(appeal);
                        const isApproving =
                            reviewingKey === `${appeal.id}-APPROVED`;
                        const isRejecting =
                            reviewingKey === `${appeal.id}-REJECTED`;
                        const isBusy = isApproving || isRejecting;

                        return (
                            <div
                                key={appeal.id}
                                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                        {targetHref ? (
                                            <Link
                                                href={targetHref}
                                                className="font-semibold text-foreground hover:underline"
                                            >
                                                {appeal.targetType} #
                                                {appeal.targetId}
                                            </Link>
                                        ) : (
                                            <span className="font-semibold text-foreground">
                                                {appeal.targetType} #
                                                {appeal.targetId}
                                            </span>
                                        )}
                                        <span>·</span>
                                        <span>
                                            by{" "}
                                            <Link
                                                href={`/profile/${appeal.userId}`}
                                                className="font-medium text-foreground hover:underline"
                                            >
                                                {appeal.username ||
                                                    `User #${appeal.userId}`}
                                            </Link>
                                        </span>
                                        <span>·</span>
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

                                <p className="whitespace-pre-line text-sm text-foreground/90">
                                    {appeal.reason}
                                </p>

                                {appeal.status === "PENDING" ? (
                                    <div className="flex flex-col gap-2 pt-1">
                                        <textarea
                                            rows={2}
                                            maxLength={500}
                                            value={responses[appeal.id] || ""}
                                            onChange={(e) =>
                                                setResponses((prev) => ({
                                                    ...prev,
                                                    [appeal.id]: e.target.value,
                                                }))
                                            }
                                            placeholder="Optional response to the user..."
                                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                                        />
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={isBusy}
                                                onClick={() =>
                                                    handleReview(
                                                        appeal.id,
                                                        "REJECTED",
                                                    )
                                                }
                                                className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                                            >
                                                {isRejecting ? (
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                ) : (
                                                    <X className="h-3.5 w-3.5" />
                                                )}
                                                <span>Reject</span>
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                disabled={isBusy}
                                                onClick={() =>
                                                    handleReview(
                                                        appeal.id,
                                                        "APPROVED",
                                                    )
                                                }
                                                className="rounded-full"
                                            >
                                                {isApproving ? (
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                ) : (
                                                    <Check className="h-3.5 w-3.5" />
                                                )}
                                                <span>Approve</span>
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    appeal.adminResponse && (
                                        <div className="rounded-lg border border-border bg-secondary/40 p-3">
                                            <p className="text-xs font-medium text-muted-foreground">
                                                Admin response
                                            </p>
                                            <p className="mt-1 whitespace-pre-line text-sm text-foreground">
                                                {appeal.adminResponse}
                                            </p>
                                        </div>
                                    )
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
