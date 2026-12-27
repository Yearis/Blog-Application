"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import SearchBar from "@/src/components/bars/SearchBar";
import Notification from "@/src/components/buttons/Notification";
import Avatar from "@/src/components/buttons/Avatar";
import AvatarMenu from "../menus/AvatarMenu";
import NotificationMenu from "../menus/NotificationMenu";
import { useAuth } from "@/src/context/AuthContext";
import { useNotif } from "@/src/components/providers/NotificationProvider";

export default function NavBar() {
    const { currentUser } = useAuth();
    const { notifications, hasUnread } = useNotif();

    return (
        <header className="sticky top-0 z-40 hidden border-b border-border/80 bg-card/85 shadow-[0_1px_3px_rgba(0,0,0,0.04)] backdrop-blur-md transition-colors duration-200 md:block">
            <nav className="flex h-14 w-full items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
                {/* Brand wordmark */}
                <Link
                    href="/"
                    className="group relative z-10 flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1 transition-opacity duration-150 hover:opacity-85"
                >
                    <span className="text-lg font-bold tracking-[0.03em] text-foreground sm:text-xl">
                        NeXus
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 transition-transform duration-200 group-hover:scale-125" />
                </Link>

                {/* Center search */}
                <div className="flex min-w-0 flex-1 justify-center px-1 sm:px-2">
                    <SearchBar />
                </div>

                {/* Right actions */}
                <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
                    <Link
                        href="/post/create"
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3.5 text-sm font-medium text-foreground shadow-xs transition-all duration-150 hover:border-foreground/25 hover:bg-secondary active:scale-[0.97]"
                    >
                        <Plus className="h-4 w-4 stroke-[2.2]" />
                        <span className="hidden sm:inline">Create Post</span>
                    </Link>

                    <NotificationMenu
                        notifications={notifications}
                        trigger={<Notification hasUnread={hasUnread} />}
                    />

                    <AvatarMenu trigger={<Avatar user={currentUser} />} />
                </div>
            </nav>
        </header>
    );
}
