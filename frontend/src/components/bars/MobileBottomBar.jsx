"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, House, Plus } from "lucide-react";
import Avatar from "@/src/components/buttons/Avatar";
import { useAuth } from "@/src/context/AuthContext";
import { useNotif } from "@/src/components/providers/NotificationProvider";

export default function MobileBottomBar() {
    const pathname = usePathname();
    const { currentUser } = useAuth();
    const { hasUnread } = useNotif();

    const isHome = pathname === "/";
    const isNotif = pathname === "/notifications";
    const profileHref = currentUser ? `/profile/${currentUser.id}` : "/login";
    const isProfile =
        Boolean(currentUser) &&
        (pathname === profileHref || pathname === "/appeals" || pathname === "/settings");

    return (
        <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-border/80 bg-card/90 px-2 backdrop-blur-md md:hidden"
        >
            {/* Home */}
            <Link
                href="/"
                aria-label="Home"
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    isHome
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
            >
                <House className={`h-5 w-5 ${isHome ? "stroke-[2.2]" : ""}`} />
            </Link>

            {/* Create post (+) */}
            <Link
                href="/post/create"
                aria-label="Create post"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground shadow-xs transition-all active:scale-95"
            >
                <Plus className="h-5 w-5 stroke-[2.2]" />
            </Link>

            {/* Notifications (opens /notifications directly) */}
            <Link
                href="/notifications"
                aria-label="Notifications"
                className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    isNotif
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
            >
                <Bell className={`h-5 w-5 ${isNotif ? "stroke-[2.2]" : ""}`} />
                {hasUnread && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive ring-2 ring-card" />
                )}
            </Link>

            {/* Profile (opens profile directly on mobile) */}
            <Link
                href={profileHref}
                aria-label="Profile"
                className={`rounded-full transition-transform active:scale-95 ${
                    isProfile ? "ring-2 ring-foreground/40 ring-offset-2 ring-offset-card" : ""
                }`}
            >
                <Avatar user={currentUser} />
            </Link>
        </nav>
    );
}
