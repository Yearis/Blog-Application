"use client";

import Link from "next/link";
import { ScrollText } from "lucide-react";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";
import { formatRelativeTime } from "@/src/lib/formatDate";

export default function AdminLogsPage() {
    const {
        data: logs,
        loading,
        error,
    } = useApiData("/api/admin/moderation-logs", { initialData: [] });

    function renderTarget(log) {
        if (log.targetCommentId && log.targetPostId) {
            return (
                <Link
                    href={`/post/${log.targetPostId}/comment/${log.targetCommentId}`}
                    className="font-medium text-foreground hover:underline"
                >
                    Comment #{log.targetCommentId} (Post #{log.targetPostId})
                </Link>
            );
        }
        if (log.targetPostId) {
            return (
                <Link
                    href={`/post/${log.targetPostId}`}
                    className="font-medium text-foreground hover:underline"
                >
                    Post #{log.targetPostId}
                </Link>
            );
        }
        if (log.targetUserId) {
            return (
                <Link
                    href={`/profile/${log.targetUserId}`}
                    className="font-medium text-foreground hover:underline"
                >
                    User #{log.targetUserId}
                </Link>
            );
        }
        return null;
    }

    return (
        <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <div className="flex items-center gap-2.5">
                <ScrollText className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Moderation logs
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Audit trail of admin bans and deletions, latest first.
                    </p>
                </div>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {loading ? (
                <Spinner label="Loading moderation logs..." className="py-8" />
            ) : logs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No moderation logs recorded yet.
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {logs.map((log) => (
                        <div
                            key={log.id}
                            className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-sm"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 font-semibold text-foreground">
                                        {log.actionType}
                                    </span>
                                    {log.criteria && (
                                        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-400">
                                            {log.criteria}
                                        </span>
                                    )}
                                    <span>
                                        by{" "}
                                        <strong className="text-foreground">
                                            {log.adminName ||
                                                `Admin #${log.adminId}`}
                                        </strong>
                                    </span>
                                    {renderTarget(log)}
                                </div>

                                <span>
                                    {formatRelativeTime(log.createdDate)}
                                </span>
                            </div>

                            {log.description && (
                                <p className="whitespace-pre-line text-sm text-foreground/90">
                                    {log.description}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
