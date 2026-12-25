"use client";

import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import NotificationCard from "@/src/components/cards/NotificationCard";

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
    // Wire to GET /api/notifications?type=...&pageNo=0&pageSize=10
    const [notifications, setNotifications] = useState([]);
    const [activeType, setActiveType] = useState("ALL");
    const loading = false;
    const error = "";

    // Later: willl read from AuthContext
    const currentUser = null;
    const isAdmin =
        currentUser?.roles?.includes("ROLE_ADMIN") ||
        currentUser?.roles?.includes("ROLE_SUPER_ADMIN");

    const visibleFilters = NOTIFICATION_FILTERS.filter(
        (filter) => filter.value !== "REPORT" || isAdmin,
    );

    const filtered = notifications
        .filter((n) => (activeType === "ALL" ? true : n.type === activeType))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    function handleMarkAsRead(id) {
        // Later: PATCH /api/notifications/{id}/read
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        );
    }

    function handleMarkAllAsRead() {
        // Later: PATCH /api/notifications/read-all
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }

    function handleDelete(id) {
        // Later: DELETE /api/notifications/{id}
        setNotifications((prev) => prev.filter((n) => n.id !== id));
    }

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
                    onClick={handleMarkAllAsRead}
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

            {!loading && filtered.length === 0 && !error ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-12 text-center">
                    <Bell className="mb-3 h-9 w-9 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">
                        No notifications yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Likes, comments, replies, and follows will show up here.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-2">
                    {filtered.map((notification) => (
                        <NotificationCard
                            key={notification.id}
                            notification={notification}
                            onMarkAsRead={handleMarkAsRead}
                            onDelete={handleDelete}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
