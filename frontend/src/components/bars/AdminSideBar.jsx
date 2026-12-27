"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    UserCog,
    Trash2,
    Ban,
    Flag,
    Scale,
    ScrollText,
} from "lucide-react";

const adminNavItems = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
    { label: "User roles", href: "/admin/roles", icon: UserCog },
    { label: "Deleted content", href: "/admin/deleted", icon: Trash2 },
    { label: "Banned users", href: "/admin/banned", icon: Ban },
    { label: "Reports", href: "/admin/reports", icon: Flag },
    { label: "Appeals", href: "/admin/appeals", icon: Scale },
    { label: "Moderation logs", href: "/admin/logs", icon: ScrollText },
];

export default function AdminSideBar() {
    const pathname = usePathname();

    return (
        <aside className="border-b border-border/80 bg-sidebar/75 px-3 py-3 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:w-52 md:shrink-0 md:border-b-0 md:border-r md:py-4">
            <p className="mb-2 hidden px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:block">
                Admin Panel
            </p>
            <nav className="flex gap-1 overflow-x-auto md:flex-col">
                {adminNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.exact
                        ? pathname === item.href
                        : pathname.startsWith(item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-150 ${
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
            </nav>
        </aside>
    );
}
