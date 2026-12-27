"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    House,
    History,
    UsersRound,
    Bookmark,
    Heart,
    Shield,
} from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";
import { isAdminUser } from "@/src/lib/roles";

const navItems = [
    { label: "Home", href: "/", icon: House },
    { label: "Following", href: "/following", icon: UsersRound },
    { label: "History", href: "/history", icon: History },
    { label: "Liked", href: "/liked", icon: Heart },
    { label: "Saved", href: "/saved", icon: Bookmark },
];

export default function SideBar() {
    const pathname = usePathname();
    const { currentUser } = useAuth();
    const isAdmin = isAdminUser(currentUser);

    return (
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 border-r border-border px-3 py-4 md:block">
            <nav className="flex flex-col gap-1">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                isActive
                                    ? "bg-secondary text-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                        </Link>
                    );
                })}

                {isAdmin && (
                    <Link
                        href="/admin"
                        className={`mt-2 flex items-center gap-3 rounded-lg border-t border-border px-3 py-2 pt-3 text-sm font-medium transition-colors ${
                            pathname.startsWith("/admin")
                                ? "bg-secondary text-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                    >
                        <Shield className="h-4 w-4 shrink-0" />
                        <span>Admin</span>
                    </Link>
                )}
            </nav>
        </aside>
    );
}
