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
        <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
            <nav className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4">
                {/* Logo */}
                <Link
                    href="/"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
                >
                    X
                </Link>

                {/* Center search */}
                <div className="flex flex-1 justify-center px-2">
                    <SearchBar />
                </div>

                {/* Right actions */}
                <div className="flex shrink-0 items-center gap-2">
                    <Link
                        href="/post/create"
                        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                        <Plus className="h-4 w-4" />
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
