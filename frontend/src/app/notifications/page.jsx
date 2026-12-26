"use client";

import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import NotificationCard from "@/src/components/cards/NotificationCard";
import { useAuth } from "@/src/context/AuthContext";
import { useNotif } from "@/src/components/providers/NotificationProvider";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

const NOTIFICATION_FILTERS = [
    { value: "ALL", label: "All" },
    { value: "FOLLOW", label: "Follows" },
    { value: "POST", label: "Posts" },
    { value: "LIKE_POST", label: "Post likes" },
    { value: "LIKE_COMMENT", label: "Comment likes" },
    { value: "COMMENT", label: "Comments" },
    { value: "REPLY", label: "Replies" },
    { value: "DELETED", label: "Deleted" },
    { value: "REPORT", label: "Reports" },
];

export default function NotificationsPage() {
    const { currentUser, loading: authLoading } = useAuth();
    const { markAsRead, markAllAsRead, deleteNotification } = useNotif();
    const [activeType, setActiveType] = useState("ALL");

    const isAdmin =
        currentUser?.roles?.includes("ROLE_ADMIN") ||
        currentUser?.roles?.includes("ROLE_SUPER_ADMIN");

    const visibleFilters = NOTIFICATION_FILTERS.filter(
        (filter) => filter.value !== "REPORT" || isAdmin,
    );

    const path =
        activeType === "ALL"
            ? "/api/notifications"
            : `/api/notifications?type=${activeType}`;

    const {
        data: notifications,
        loading: notifLoading,
        loadingMore,
        error,
        hasMore,
        loadMore,
    } = useInfiniteApiData(path, {
        pageSize: 10,
        enabled: !authLoading && Boolean(currentUser),
    });

    if (!authLoading && !currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Notifications
                </h1>
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    Please log in to view your notifications.
                </p>
            </section>
        );
    }

    const sorted = [...notifications].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );
    const unreadCount = sorted.filter((n) => !n.isRead).length;
    const loading = authLoading || notifLoading;

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Notifications
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {unreadCount > 0
                            ? `${unreadCount} unread`
                            : "You're all caught up."}
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                    className="rounded-full px-3"
                >
                    <CheckCheck className="h-4 w-4" />
                    <span>Mark all as read</span>
                </Button>
            </div>

            {/* Type filter bar */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
                {visibleFilters.map((filter) => {
                    const isActive = activeType === filter.value;

                    return (
                        <Button
                            key={filter.value}
                            type="button"
                            variant={isActive ? "default" : "outline"}
                            size="xs"
                            onClick={() => setActiveType(filter.value)}
                            className="shrink-0 rounded-full px-3"
                        >
                            {filter.label}
                        </Button>
                    );
                })}
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {loading && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    Loading notifications...
                </p>
            )}

            {!loading && sorted.length === 0 && !error && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-12 text-center">
                    <Bell className="mb-3 h-9 w-9 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">
                        No notifications yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Likes, comments, replies, and follows will show up here.
                    </p>
                </div>
            )}

            {!loading && sorted.length > 0 && (
                <div className="flex flex-col gap-2">
                    {sorted.map((notification) => (
                        <NotificationCard
                            key={notification.id}
                            notification={notification}
                            onMarkAsRead={markAsRead}
                            onDelete={deleteNotification}
                        />
                    ))}

                    {hasMore && (
                        <div className="flex justify-center pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={loadMore}
                                disabled={loadingMore}
                                className="rounded-full px-6"
                            >
                                {loadingMore ? "Loading..." : "Load more"}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
