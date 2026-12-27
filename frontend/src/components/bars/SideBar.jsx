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
            className={`sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 border-r border-border px-2 py-3 transition-all md:block ${
                collapsed ? "w-14" : "w-fit"
            }`}
        >
            <div
                className={`mb-2 flex ${collapsed ? "justify-center" : "justify-end"}`}
            >
                <button
                    type="button"
                    onClick={() => setCollapsed((prev) => !prev)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
                            className={`flex items-center whitespace-nowrap rounded-lg py-2 text-sm font-medium transition-colors ${
                                collapsed
                                    ? "justify-center px-2"
                                    : "gap-2.5 px-2.5"
                            } ${
                                isActive
                                    ? "bg-secondary text-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            {!collapsed && <span>{item.label}</span>}
                        </Link>
                    );
                })}

                {isAdmin && (
                    <Link
                        href="/admin"
                        title={collapsed ? "Admin" : undefined}
                        className={`mt-2 flex items-center whitespace-nowrap rounded-lg border-t border-border py-2 pt-3 text-sm font-medium transition-colors ${
                            collapsed ? "justify-center px-2" : "gap-2.5 px-2.5"
                        } ${
                            pathname.startsWith("/admin")
                                ? "bg-secondary text-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                    >
                        <Shield className="h-4 w-4 shrink-0" />
                        {!collapsed && <span>Admin</span>}
                    </Link>
                )}
            </nav>
        </aside>
    );
}
