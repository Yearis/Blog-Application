"use client";

import Link from "next/link";
import { Users, FileText, Ban, Flag, ArrowRight } from "lucide-react";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";

export default function AdminOverviewPage() {
    const {
        data: stats,
        loading,
        error,
    } = useApiData("/api/admin/stats", { initialData: null });

    const cards = [
        {
            label: "Total users",
            value: stats?.totalUsers ?? 0,
            icon: Users,
            href: "/admin/roles",
            color: "text-blue-600 bg-blue-500/10",
        },
        {
            label: "Active posts",
            value: stats?.totalPosts ?? 0,
            icon: FileText,
            href: "/admin/deleted",
            color: "text-emerald-600 bg-emerald-500/10",
        },
        {
            label: "Banned users",
            value: stats?.bannedUsers ?? 0,
            icon: Ban,
            href: "/admin/banned",
            color: "text-destructive bg-destructive/10",
        },
        {
            label: "Pending reports",
            value: stats?.pendingReports ?? 0,
            icon: Flag,
            href: "/admin/reports",
            color: "text-amber-600 bg-amber-500/10",
        },
    ];

    const quickLinks = [
        {
            title: "User roles",
            description: "Search users and promote or demote their roles.",
            href: "/admin/roles",
        },
        {
            title: "Deleted content",
            description: "Review and restore soft-deleted posts, comments, and users.",
            href: "/admin/deleted",
        },
        {
            title: "Reports",
            description: "Inspect grouped reports sorted by frequency or date.",
            href: "/admin/reports",
        },
        {
            title: "Appeals",
            description: "Review ban and content removal appeals.",
            href: "/admin/appeals",
        },
        {
            title: "Banned users",
            description: "Manage currently banned accounts and lift bans.",
            href: "/admin/banned",
        },
        {
            title: "Moderation logs",
            description: "Browse the audit trail of admin actions.",
            href: "/admin/logs",
        },
    ];

    return (
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Admin overview
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Live platform stats and quick access to moderation tools.
                </p>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {loading ? (
                <Spinner label="Loading stats..." className="py-10" />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {cards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <Link
                                key={card.label}
                                href={card.href}
                                className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-foreground/30"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-muted-foreground">
                                        {card.label}
                                    </span>
                                    <span
                                        className={`flex h-9 w-9 items-center justify-center rounded-full ${card.color}`}
                                    >
                                        <Icon className="h-4 w-4" />
                                    </span>
                                </div>
                                <p className="text-3xl font-semibold tracking-tight text-foreground">
                                    {card.value}
                                </p>
                            </Link>
                        );
                    })}
                </div>
            )}

            <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                {quickLinks.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/40"
                    >
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">
                                {item.title}
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {item.description}
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-foreground">
                            Open
                            <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
}
