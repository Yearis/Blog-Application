"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    UsersRound,
    History,
    Heart,
    Bookmark,
    Shield,
    Scale,
    X,
} from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";
import { isAdminUser } from "@/src/lib/roles";

const drawerItems = [
    { label: "Following", href: "/following", icon: UsersRound },
    { label: "History", href: "/history", icon: History },
    { label: "Liked", href: "/liked", icon: Heart },
    { label: "Saved", href: "/saved", icon: Bookmark },
    { label: "Notices", href: "/appeals", icon: Scale },
];

export default function MobileSideBar({ open, onClose }) {
    const pathname = usePathname();
    const { currentUser } = useAuth();
    const isAdmin = isAdminUser(currentUser);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 md:hidden">
            {/* Backdrop */}
            <button
                type="button"
                aria-label="Close menu"
                onClick={onClose}
                className="absolute inset-0 bg-background/70 backdrop-blur-xs"
            />

            {/* Drawer panel */}
            <aside className="relative flex h-full w-64 max-w-[80vw] flex-col border-r border-border bg-sidebar p-4 shadow-xl">
                <div className="mb-4 flex items-center justify-between border-b border-border/70 pb-3">
                    <div className="flex items-center gap-1.5">
                        <span className="text-lg font-bold tracking-[0.03em] text-foreground">
                            NeXus
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sidebar"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    >
                        <X className="h-4.5 w-4.5" />
                    </button>
                </div>

                <nav className="flex flex-col gap-1">
                    {drawerItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={onClose}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                                    isActive
                                        ? "bg-sidebar-accent text-sidebar-foreground shadow-xs"
                                        : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                                }`}
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}

                    {isAdmin && (
                        <div className="mt-3 border-t border-border/70 pt-3">
                            <Link
                                href="/admin"
                                onClick={onClose}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                                    pathname.startsWith("/admin")
                                        ? "bg-sidebar-accent text-sidebar-foreground shadow-xs"
                                        : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                                }`}
                            >
                                <Shield className="h-4 w-4 shrink-0" />
                                <span>Admin</span>
                            </Link>
                        </div>
                    )}
                </nav>
            </aside>
        </div>
    );
}
