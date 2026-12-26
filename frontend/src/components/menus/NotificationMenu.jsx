"use client";

import Link from "next/link";
import { ArrowRight, Bell } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatRelativeTime } from "@/src/lib/formatDate";
import { useNotif } from "@/src/components/providers/NotificationProvider";

export default function NotificationMenu({ trigger, notifications = [] }) {
    const { markAsRead } = useNotif();

    const recentNotifications = [...notifications]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={trigger} />

            <DropdownMenuContent
                align="end"
                className="w-72! sm:w-80! max-w-[calc(100vw-2rem)] p-0"
            >
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="px-3 py-2 text-sm font-medium text-foreground">
                        Notifications
                    </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {recentNotifications.length > 0 ? (
                    recentNotifications.map((item) => {
                        const isUnread = !item.isRead;
                        const href =
                            item.type === "FOLLOW" && item.senderId
                                ? `/profile/${item.senderId}`
                                : item.targetId
                                  ? `/post/${item.targetId}`
                                  : "/notifications";

                        return (
                            <DropdownMenuItem
                                key={item.id}
                                render={<Link href={href} />}
                                onClick={() => {
                                    if (isUnread) markAsRead(item.id);
                                }}
                                className={`px-3 py-2.5 ${
                                    isUnread ? "bg-primary/5" : ""
                                }`}
                            >
                                <div className="flex w-full items-start gap-2">
                                    {isUnread && (
                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                                    )}
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <span
                                            className={`line-clamp-2 text-sm ${
                                                isUnread
                                                    ? "font-medium text-foreground"
                                                    : "text-foreground/80"
                                            }`}
                                        >
                                            {item.message}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {formatRelativeTime(item.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            </DropdownMenuItem>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                        <Bell
                            className="mb-3 h-10 w-10 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <p className="text-sm font-medium text-foreground">
                            Your notifications live here
                        </p>
                        <p className="mt-1 max-w-65 text-xs text-muted-foreground">
                            Follow creators and interact with posts to get
                            updates here.
                        </p>
                    </div>
                )}

                <DropdownMenuSeparator />

                <DropdownMenuItem
                    render={<Link href="/notifications" />}
                    className="flex items-center justify-center gap-1 py-2 text-sm font-medium"
                >
                    <span>View all</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
