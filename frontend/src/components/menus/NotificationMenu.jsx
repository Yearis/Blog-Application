"use client";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    // DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ArrowRight, Bell } from "lucide-react";
import Link from "next/link";

export default function NotificationMenu({ trigger, notifications = [] }) {
    const recentNotifications = [...notifications]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={trigger} />

            <DropdownMenuContent
                align="end"
                className="w-64! sm:w-72! max-w-[calc(100vw-2rem)] px-3 py-2"
            >
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="p-0 text-sm font-medium text-foreground">
                        Notifications
                    </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {/* here we render few recent notifications, which will live in a context*/}
                {recentNotifications.length > 0 ? (
                    // render recent notifs
                    recentNotifications.map((item) => (
                        <DropdownMenuItem
                            key={item.id}
                            // render={
                            //     <Link href={item.href ?? "/notifications"} />
                            // }
                        >
                            {/* dummy strcuture */}
                            <div className="flex flex-col">
                                <span className="text-sm">{item.message}</span>
                                <span className="text-xs text-muted-foreground">
                                    {item.timeAgo}
                                </span>
                            </div>
                        </DropdownMenuItem>
                    ))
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
                            Subscribe to your favourite channels to receive
                            notifications about their latest posts.
                        </p>
                    </div>
                )}

                <DropdownMenuSeparator className="my-0" />

                <DropdownMenuItem
                    className="h-7 w-full justify-start gap-1 rounded-none rounded-b-lg bg-transparent px-2.5 py-0 text-xs! font-medium text-muted-foreground focus:bg-transparent focus:text-foreground focus:underline"
                    render={<Link href="/notifications" />}
                >
                    View More
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
