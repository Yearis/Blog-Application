"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FollowListView({
    username = "",
    initialTab = "followers",
    backHref = "/",
    followers = [],
    following = [],
    loading = false,
    error = "",
    hasMoreFollowers = false,
    followersLoadingMore = false,
    onLoadMoreFollowers = null,
    hasMoreFollowing = false,
    followingLoadingMore = false,
    onLoadMoreFollowing = null,
}) {
    const normalizedInitial =
        initialTab === "following" ? "following" : "followers";
    const [activeTab, setActiveTab] = useState(normalizedInitial);

    const activeList = activeTab === "followers" ? followers : following;
    const hasMore =
        activeTab === "followers" ? hasMoreFollowers : hasMoreFollowing;
    const loadingMore =
        activeTab === "followers" ? followersLoadingMore : followingLoadingMore;
    const onLoadMore =
        activeTab === "followers" ? onLoadMoreFollowers : onLoadMoreFollowing;

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
            {/* Back link + heading */}
            <div className="flex items-center gap-3">
                <Link
                    href={backHref}
                    aria-label="Back to profile"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted"
                >
                    <ArrowLeft className="h-4 w-4" />
                </Link>

                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-foreground">
                        {username ? username : "Connections"}
                    </h1>
                    <p className="text-xs text-muted-foreground">
                        Followers and following
                    </p>
                </div>
            </div>

            {/* Horizontal tabs: Followers | Following */}
            <div className="flex border-b border-border">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setActiveTab("followers")}
                    className={`rounded-none border-b-2 px-5 py-2.5 text-sm font-medium ${
                        activeTab === "followers"
                            ? "border-primary text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Followers
                </Button>

                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setActiveTab("following")}
                    className={`rounded-none border-b-2 px-5 py-2.5 text-sm font-medium ${
                        activeTab === "following"
                            ? "border-primary text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Following
                </Button>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {loading && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    Loading...
                </p>
            )}

            {!loading && !error && activeList.length === 0 && (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    {activeTab === "followers"
                        ? "No followers yet."
                        : "Not following anyone yet."}
                </div>
            )}

            {!loading && activeList.length > 0 && (
                <div className="flex flex-col gap-2.5">
                    {activeList.map((user) => (
                        <Link
                            key={user.id}
                            href={`/profile/${user.id}`}
                            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-muted/40"
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-sm font-semibold text-foreground">
                                {user.username?.[0]?.toUpperCase() || (
                                    <UserRound className="h-4 w-4" />
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-foreground">
                                    {user.username}
                                </p>
                                {/* {user.about && (
                                    <p className="truncate text-xs text-muted-foreground">
                                        {user.about}
                                    </p>
                                )} */}
                            </div>
                        </Link>
                    ))}

                    {hasMore && onLoadMore && (
                        <div className="flex justify-center pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onLoadMore}
                                disabled={loadingMore}
                                className="rounded-full px-6"
                            >
                                {loadingMore ? "Loading..." : "Load more"}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
