"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import NotificationCard from "@/src/components/cards/NotificationCard";
import { useAuth } from "@/src/context/AuthContext";
import { useNotif } from "@/src/components/providers/NotificationProvider";
import { useApiData } from "@/src/hooks/useApiData";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";
import { formatRelativeTime } from "@/src/lib/formatDate";

const STATUS_STYLES = {
    PENDING:
        "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    APPROVED:
        "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    REJECTED: "border-destructive/40 bg-destructive/10 text-destructive",
};

function NoticesContent() {
    const searchParams = useSearchParams();
    const initialTab =
        searchParams.get("tab") === "appeals" ? "appeals" : "notices";

    const [activeTab, setActiveTab] = useState(initialTab);
    const { currentUser, loading: authLoading } = useAuth();
    const { markAsRead, deleteNotification } = useNotif();

    const isAuthed = !authLoading && Boolean(currentUser);

    const {
        data: adminNotices,
        loading: noticesLoading,
        loadingMore: noticesLoadingMore,
        error: noticesError,
        hasMore: hasMoreNotices,
        loadMore: loadMoreNotices,
    } = useInfiniteApiData("/api/notifications?type=DELETED", {
        pageSize: 10,
        enabled: isAuthed && activeTab === "notices",
    });

    const {
        data: myAppeals,
        loading: appealsLoading,
        error: appealsError,
    } = useApiData("/api/appeals/me", {
        initialData: [],
        enabled: isAuthed && activeTab === "appeals",
    });

    if (authLoading) {
        return <Spinner label="Loading notices..." className="py-16" />;
    }

    if (!currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-8">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Notices
                </h1>
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    Please log in to view admin notices and your past appeals.
                </p>
            </section>
        );
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
            <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-6 w-6 text-foreground" />
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Notices
                </h1>
            </div>

            <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-border/70 bg-secondary/50 p-1">
                <button
                    type="button"
                    onClick={() => setActiveTab("notices")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                        activeTab === "notices"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Admin notices
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("appeals")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                        activeTab === "appeals"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Past appeals
                </button>
            </div>

            {activeTab === "notices" && (
                <div className="flex flex-col gap-3">
                    {noticesError && (
                        <p
                            role="alert"
                            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                        >
                            {noticesError}
                        </p>
                    )}

                    {noticesLoading && (
                        <Spinner
                            label="Loading admin notices..."
                            className="py-6"
                        />
                    )}

                    {!noticesLoading &&
                        !noticesError &&
                        adminNotices.length === 0 && (
                            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                                No admin notices yet.
                            </div>
                        )}

                    {!noticesLoading && adminNotices.length > 0 && (
                        <div className="flex flex-col gap-2">
                            {adminNotices.map((notice) => (
                                <NotificationCard
                                    key={notice.id}
                                    notification={notice}
                                    onMarkAsRead={markAsRead}
                                    onDelete={deleteNotification}
                                />
                            ))}
                        </div>
                    )}

                    {hasMoreNotices && (
                        <div className="flex justify-center pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={loadMoreNotices}
                                disabled={noticesLoadingMore}
                                className="rounded-full"
                            >
                                {noticesLoadingMore && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                <span>
                                    {noticesLoadingMore
                                        ? "Loading..."
                                        : "Load more"}
                                </span>
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {activeTab === "appeals" && (
                <div className="flex flex-col gap-3">
                    {appealsError && (
                        <p
                            role="alert"
                            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                        >
                            {appealsError}
                        </p>
                    )}

                    {appealsLoading && (
                        <Spinner
                            label="Loading your appeals..."
                            className="py-6"
                        />
                    )}

                    {!appealsLoading &&
                        !appealsError &&
                        myAppeals.length === 0 && (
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
                                                {appeal.targetType} #
                                                {appeal.targetId}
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
            )}
        </section>
    );
}

export default function NoticesPage() {
    return (
        <Suspense
            fallback={<Spinner label="Loading notices..." className="py-16" />}
        >
            <NoticesContent />
        </Suspense>
    );
}
