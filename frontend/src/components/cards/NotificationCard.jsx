"use client";

import Link from "next/link";
import {
    UserPlus,
    FileText,
    Heart,
    MessageSquare,
    Reply,
    Trash2,
    Flag,
    Bell,
    Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/src/lib/formatDate";

const TYPE_META = {
    FOLLOW: {
        icon: UserPlus,
        color: "text-blue-600 bg-blue-500/10",
        getHref: (n) => (n.senderId ? `/profile/${n.senderId}` : null),
    },
    POST: {
        icon: FileText,
        color: "text-foreground bg-secondary",
        getHref: (n) => (n.targetId ? `/post/${n.targetId}` : null),
    },
    LIKE_POST: {
        icon: Heart,
        color: "text-rose-600 bg-rose-500/10",
        getHref: (n) => (n.targetId ? `/post/${n.targetId}` : null),
    },
    LIKE_COMMENT: {
        icon: Heart,
        color: "text-rose-600 bg-rose-500/10",
        getHref: (n) => (n.targetId ? `/post/${n.targetId}#comments` : null),
    },
    COMMENT: {
        icon: MessageSquare,
        color: "text-emerald-600 bg-emerald-500/10",
        getHref: (n) => (n.targetId ? `/post/${n.targetId}#comments` : null),
    },
    REPLY: {
        icon: Reply,
        color: "text-emerald-600 bg-emerald-500/10",
        getHref: (n) => (n.targetId ? `/post/${n.targetId}#comments` : null),
    },
    DELETED: {
        icon: Trash2,
        color: "text-destructive bg-destructive/10",
        getHref: () => null,
    },
    REPORT: {
        icon: Flag,
        color: "text-amber-600 bg-amber-500/10",
        getHref: () => null,
    },
};

export default function NotificationCard({
    notification,
    onMarkAsRead,
    onDelete,
}) {
    const meta = TYPE_META[notification.type] ?? {
        icon: Bell,
        color: "text-muted-foreground bg-secondary",
        getHref: () => null,
    };

    const Icon = meta.icon;
    const href = meta.getHref(notification);
    const isUnread = !notification.isRead;

    const bodyContent = (
        <div className="flex min-w-0 flex-1 items-start gap-3">
            <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.color}`}
            >
                <Icon className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
                <p
                    className={`text-sm leading-snug ${
                        isUnread
                            ? "font-medium text-foreground"
                            : "text-foreground/80"
                    }`}
                >
                    {notification.message}
                </p>
                <span className="mt-1 block text-xs text-muted-foreground">
                    {formatRelativeTime(notification.createdAt)}
                </span>
            </div>
        </div>
    );

    return (
        <div
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 transition-colors ${
                isUnread
                    ? "border-primary/30 bg-primary/5"
                    : "border-border bg-card hover:bg-muted/40"
            }`}
        >
            {/* Unread dot */}
            {isUnread && (
                <span
                    aria-label="Unread"
                    className="h-2 w-2 shrink-0 rounded-full bg-primary"
                />
            )}

            {/* Main clickable notification content */}
            {href ? (
                <Link
                    href={href}
                    onClick={() => {
                        if (isUnread) onMarkAsRead?.(notification.id);
                    }}
                    className="min-w-0 flex-1"
                >
                    {bodyContent}
                </Link>
            ) : (
                <div className="min-w-0 flex-1">{bodyContent}</div>
            )}

            {/* Right actions: Mark as read (when unread) + Delete */}
            <div className="flex shrink-0 items-center gap-1">
                {isUnread && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onMarkAsRead?.(notification.id)}
                        aria-label="Mark as read"
                        title="Mark as read"
                    >
                        <Check className="h-4 w-4" />
                    </Button>
                )}

                <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onDelete?.(notification.id)}
                    aria-label="Delete notification"
                    title="Delete notification"
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
