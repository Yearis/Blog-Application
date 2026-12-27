"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";
import { apiFetch } from "@/src/lib/api";
import { formatRelativeTime } from "@/src/lib/formatDate";

const REPORT_TABS = [
    { id: "posts", label: "Posts" },
    { id: "comments", label: "Comments" },
    { id: "users", label: "Users" },
];

const STATUS_FILTERS = [
    { id: "unresolved", label: "Unresolved" },
    { id: "resolved", label: "Resolved" },
    { id: "all", label: "All" },
];

export default function AdminReportsPage() {
    const [activeTab, setActiveTab] = useState("posts");
    const [statusFilter, setStatusFilter] = useState("unresolved");
    const [sortBy, setSortBy] = useState("count"); // "count" | "latest"
    const [resolvingKey, setResolvingKey] = useState(null);
    const [actionError, setActionError] = useState("");
    const queryClient = useQueryClient();

    const endpoint = `/api/admin/reports/${activeTab}`;

    const {
        data: summaries,
        loading,
        error,
    } = useApiData(endpoint, { initialData: [] });

    const sortedSummaries = useMemo(() => {
        const raw = Array.isArray(summaries) ? summaries : [];
        const list =
            statusFilter === "resolved"
                ? raw.filter((item) => item.resolved === true)
                : statusFilter === "unresolved"
                  ? raw.filter((item) => item.resolved !== true)
                  : raw;

        const copy = [...list];
        if (sortBy === "latest") {
            return copy.sort(
                (a, b) =>
                    new Date(b.latestReport || 0).getTime() -
                    new Date(a.latestReport || 0).getTime(),
            );
        }
        return copy.sort(
            (a, b) => (b.reportCount ?? 0) - (a.reportCount ?? 0),
        );
    }, [summaries, statusFilter, sortBy]);

    async function handleResolveAll(type, targetId) {
        const key = `${type}-${targetId}`;
        setActionError("");
        setResolvingKey(key);
        try {
            await apiFetch(`/api/admin/reports/${type}/${targetId}/resolve`, {
                method: "PATCH",
            });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/admin/reports/${type}`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/stats"],
            });
        } catch (err) {
            setActionError(err.message || "Failed to resolve reports.");
        } finally {
            setResolvingKey(null);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <div className="flex items-center gap-2.5">
                <Flag className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Reports
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Review unresolved reports grouped by target.
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
                <div className="flex gap-2">
                    {REPORT_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setActiveTab(tab.id);
                                setActionError("");
                            }}
                            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                                activeTab === tab.id
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 rounded-full border border-border bg-secondary/40 p-0.5 text-xs">
                        {STATUS_FILTERS.map((filter) => (
                            <button
                                key={filter.id}
                                type="button"
                                onClick={() => setStatusFilter(filter.id)}
                                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                                    statusFilter === filter.id
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-1 rounded-full border border-border bg-secondary/40 p-0.5 text-xs">
                        <button
                            type="button"
                            onClick={() => setSortBy("count")}
                            className={`rounded-full px-3 py-1 font-medium transition-colors ${
                                sortBy === "count"
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            Most reported
                        </button>
                        <button
                            type="button"
                            onClick={() => setSortBy("latest")}
                            className={`rounded-full px-3 py-1 font-medium transition-colors ${
                                sortBy === "latest"
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            Latest
                        </button>
                    </div>
                </div>
            </div>

            {statusFilter === "resolved" && (
                <p className="rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">
                    Note: The backend report summary endpoints currently return
                    unresolved reports only. Add a `resolved` filter param there
                    to populate resolved reports.
                </p>
            )}

            {(error || actionError) && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {actionError || error}
                </p>
            )}

            {loading ? (
                <Spinner label="Loading reports..." className="py-8" />
            ) : sortedSummaries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No unresolved {activeTab} reports.
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {sortedSummaries.map((item) => {
                        const isResolving =
                            resolvingKey === `${activeTab}-${item.targetId}`;

                        return (
                            <div
                                key={`${activeTab}-${item.targetId}`}
                                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                            >
                                <Link
                                    href={`/admin/reports/${activeTab}/${item.targetId}`}
                                    className="min-w-0 flex-1 group"
                                >
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="truncate text-sm font-semibold text-foreground group-hover:underline">
                                            {item.targetLabel ||
                                                `Target #${item.targetId}`}
                                        </h2>
                                        <span className="text-xs text-muted-foreground">
                                            #{item.targetId}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Latest report{" "}
                                        {formatRelativeTime(item.latestReport)}
                                    </p>
                                </Link>

                                <div className="flex shrink-0 items-center gap-2.5">
                                    <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                        {item.reportCount}{" "}
                                        {item.reportCount === 1
                                            ? "report"
                                            : "reports"}
                                    </span>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isResolving}
                                        onClick={() =>
                                            handleResolveAll(
                                                activeTab,
                                                item.targetId,
                                            )
                                        }
                                        className="rounded-full text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                    >
                                        {isResolving ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                        )}
                                        <span>Resolve all</span>
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
