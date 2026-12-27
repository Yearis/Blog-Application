"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Ban, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useApiData } from "@/src/hooks/useApiData";
import { apiFetch } from "@/src/lib/api";

export default function AdminBannedPage() {
    const queryClient = useQueryClient();
    const [unbanningId, setUnbanningId] = useState(null);
    const [actionError, setActionError] = useState("");

    const {
        data: bannedUsers,
        loading,
        error,
    } = useApiData("/api/admin/users/banned", { initialData: [] });

    async function handleUnban(userId) {
        setActionError("");
        setUnbanningId(userId);
        try {
            await apiFetch(`/api/admin/users/${userId}/unban`, {
                method: "PUT",
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/users/banned"],
            });
            queryClient.invalidateQueries({
                queryKey: ["api", "/api/admin/stats"],
            });
        } catch (err) {
            setActionError(err.message || "Failed to unban user.");
        } finally {
            setUnbanningId(null);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <div className="flex items-center gap-2.5">
                <Ban className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Banned users
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        View currently banned accounts and lift bans.
                    </p>
                </div>
            </div>

            {(error || actionError) && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {actionError || error}
                </p>
            )}

            {loading ? (
                <Spinner label="Loading banned users..." className="py-8" />
            ) : bannedUsers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No banned users right now.
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {bannedUsers.map((user) => {
                        const isUnbanning = unbanningId === user.id;
                        return (
                            <div
                                key={user.id}
                                className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm"
                            >
                                <Link
                                    href={`/profile/${user.id}`}
                                    className="min-w-0 flex-1 group"
                                >
                                    <p className="font-semibold text-foreground group-hover:underline">
                                        {user.username}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        User #{user.id} ·{" "}
                                        {user.followersCount ?? 0} followers
                                    </p>
                                </Link>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isUnbanning}
                                    onClick={() => handleUnban(user.id)}
                                    className="shrink-0 rounded-full text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                >
                                    {isUnbanning ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                    )}
                                    <span>Unban</span>
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
