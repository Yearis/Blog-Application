"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    Flag,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";
import { apiFetch } from "@/src/lib/api";
import { formatRelativeTime } from "@/src/lib/formatDate";

const VALID_TYPES = new Set(["posts", "comments", "users"]);

export default function AdminReportDetailPage() {
    const { type, targetId } = useParams();
    const queryClient = useQueryClient();

    const [resolvingId, setResolvingId] = useState(null);
    const [resolvingAll, setResolvingAll] = useState(false);
    const [actionError, setActionError] = useState("");

    const isValidType = VALID_TYPES.has(type);
    const endpoint = `/api/admin/reports/${type}/${targetId}`;

    const {
        data: reports,
        loading,
        error,
    } = useApiData(endpoint, {
        initialData: [],
        enabled: isValidType && Boolean(targetId),
    });

    if (!isValidType) {
        return (
            <section className="mx-auto flex w-full max-w-3xl flex-col gap-4">
                <h1 className="text-xl font-semibold text-foreground">
                    Invalid report category
                </h1>
                <Link
                    href="/admin/reports"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to reports</span>
                </Link>
            </section>
        );
    }

    const firstReport = reports[0];
    const targetHref =
        type === "posts"
            ? `/post/${targetId}`
            : type === "users"
              ? `/profile/${targetId}`
              : firstReport?.reportedPostId
                ? `/post/${firstReport.reportedPostId}/comment/${targetId}`
                : null;

    async function handleResolveSingle(reportId) {
        setActionError("");
        setResolvingId(reportId);
        try {
            await apiFetch(`/api/admin/reports/${reportId}/resolve`, {
                method: "PATCH",
            });
            queryClient.invalidateQueries({ queryKey: ["api", endpoint] });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/admin/reports/${type}`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/stats"],
            });
        } catch (err) {
            setActionError(err.message || "Failed to resolve report.");
        } finally {
            setResolvingId(null);
        }
    }

    async function handleResolveAll() {
        setActionError("");
        setResolvingAll(true);
        try {
            await apiFetch(`/api/admin/reports/${type}/${targetId}/resolve`, {
                method: "PATCH",
            });
            queryClient.invalidateQueries({ queryKey: ["api", endpoint] });
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/admin/reports/${type}`],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/stats"],
            });
        } catch (err) {
            setActionError(err.message || "Failed to resolve reports.");
        } finally {
            setResolvingAll(false);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Link
                        href="/admin/reports"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label="Back to reports"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
                            <Flag className="h-5 w-5" />
                            <span>
                                {type.slice(0, -1).toUpperCase()} #{targetId}{" "}
                                reports
                            </span>
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            {reports.length} unresolved{" "}
                            {reports.length === 1 ? "report" : "reports"}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {targetHref && (
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            className="rounded-full"
                            render={<Link href={targetHref} />}
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Open target</span>
                        </Button>
                    )}

                    {reports.length > 0 && (
                        <Button
                            type="button"
                            size="sm"
                            disabled={resolvingAll}
                            onClick={handleResolveAll}
                            className="rounded-full"
                        >
                            {resolvingAll ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            <span>Resolve all</span>
                        </Button>
                    )}
                </div>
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
                <Spinner label="Loading report details..." className="py-8" />
            ) : reports.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No unresolved reports remain for this target.
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {reports.map((report) => {
                        const isResolving = resolvingId === report.id;

                        return (
                            <div
                                key={report.id}
                                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                        <span className="font-semibold text-foreground">
                                            {report.reporterName ||
                                                `User #${report.reporterId}`}
                                        </span>
                                        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-400">
                                            {report.criteria}
                                        </span>
                                        <span>
                                            {formatRelativeTime(
                                                report.createdDate,
                                            )}
                                        </span>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        disabled={isResolving}
                                        onClick={() =>
                                            handleResolveSingle(report.id)
                                        }
                                        className="rounded-full text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                    >
                                        {isResolving ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="h-3 w-3" />
                                        )}
                                        <span>Resolve</span>
                                    </Button>
                                </div>

                                <p className="whitespace-pre-line text-sm text-foreground/90">
                                    {report.description ||
                                        "No additional description provided."}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
