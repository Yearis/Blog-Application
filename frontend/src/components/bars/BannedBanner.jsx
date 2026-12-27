"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";

export default function BannedBanner() {
    const { currentUser } = useAuth();

    if (!currentUser?.isBanned) return null;

    return (
        <div
            role="alert"
            className="w-full border-b border-destructive/30 bg-destructive px-4 py-2.5 text-destructive-foreground"
        >
            <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-2 font-medium">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Your account is currently banned.
                </span>

                <Link
                    href="/banned"
                    className="font-semibold underline underline-offset-4 transition-opacity hover:opacity-80"
                >
                    Know why?
                </Link>
            </div>
        </div>
    );
}
