"use client";

import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";
import Spinner from "@/src/components/Spinner";

export default function BannedPage() {
    const { currentUser, loading: authLoading } = useAuth();

    if (authLoading) {
        return <Spinner label="Loading account status..." className="py-16" />;
    }

    if (!currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-12 text-center">
                <h1 className="text-2xl font-semibold text-foreground">
                    Account status
                </h1>
                <p className="text-sm text-muted-foreground">
                    Please log in to view your account status.
                </p>
                <div className="flex justify-center pt-2">
                    <Link
                        href="/login"
                        className="inline-flex h-9 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90"
                    >
                        Log in
                    </Link>
                </div>
            </section>
        );
    }

    const reason =
        currentUser.banReason ||
        currentUser.banCriteria ||
        "Violation of community guidelines";
    const description = currentUser.banDescription || "";

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
            <div className="rounded-2xl border border-destructive/40 bg-card p-6 shadow-sm">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                        <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                            {currentUser.isBanned
                                ? "Your account is banned"
                                : "Account in good standing"}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {currentUser.isBanned
                                ? "An administrator has restricted your account from posting, commenting, and interacting."
                                : "Your account is not currently banned."}
                        </p>
                    </div>
                </div>

                {currentUser.isBanned && (
                    <div className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-secondary/40 p-4">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Reason
                            </p>
                            <p className="mt-1 text-sm font-semibold text-foreground">
                                {reason}
                            </p>
                        </div>

                        {description && (
                            <div className="border-t border-border pt-3">
                                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Administrator description
                                </p>
                                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                                    {description}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                    If you believe this decision was made in error or would like
                    an administrator to review it, you can submit an appeal with
                    any helpful context.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                        href="/appeals/new?type=USER_BAN"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                        <span>Submit appeal</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>

                    <Link
                        href="/appeals?tab=appeals"
                        className="inline-flex h-9 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                        View my appeals
                    </Link>
                </div>
            </div>
        </section>
    );
}
