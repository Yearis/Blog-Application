"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    House,
    History,
    UsersRound,
    Bookmark,
    Heart,
    Shield,
    PanelLeftClose,
    PanelLeftOpen,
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
    const [collapsed, setCollapsed] = useState(false);

    return (
        <aside
            className={`sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 border-r border-border/80 bg-sidebar px-2.5 py-3 transition-all duration-200 ease-out md:block ${
                collapsed ? "w-14" : "w-48"
            }`}
        >
            <div
                className={`mb-2.5 flex items-center ${collapsed ? "justify-center" : "justify-between px-1"}`}
            >
                {!collapsed && (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Menu
                    </span>
                )}
                <button
                    type="button"
                    onClick={() => setCollapsed((prev) => !prev)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                >
                    {collapsed ? (
                        <PanelLeftOpen className="h-4 w-4" />
                    ) : (
                        <PanelLeftClose className="h-4 w-4" />
                    )}
                </button>
            </div>

            <nav className="flex flex-col gap-1">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            title={collapsed ? item.label : undefined}
                            className={`flex items-center whitespace-nowrap rounded-lg py-2 text-sm font-medium transition-all duration-150 ${
                                collapsed
                                    ? "justify-center px-2"
                                    : "gap-3 px-3"
                            } ${
                                isActive
                                    ? "bg-sidebar-accent text-sidebar-foreground shadow-xs"
                                    : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                            }`}
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            {!collapsed && <span>{item.label}</span>}
                        </Link>
                    );
                })}

                {isAdmin && (
                    <div className="mt-3 border-t border-border/70 pt-3">
                        <Link
                            href="/admin"
                            title={collapsed ? "Admin" : undefined}
                            className={`flex items-center whitespace-nowrap rounded-lg py-2 text-sm font-medium transition-all duration-150 ${
                                collapsed
                                    ? "justify-center px-2"
                                    : "gap-3 px-3"
                            } ${
                                pathname.startsWith("/admin")
                                    ? "bg-sidebar-accent text-sidebar-foreground shadow-xs"
                                    : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                            }`}
                        >
                            <Shield className="h-4 w-4 shrink-0" />
                            {!collapsed && <span>Admin</span>}
                        </Link>
                    </div>
                )}
            </nav>
        </aside>
    );
}
