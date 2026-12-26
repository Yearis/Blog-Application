"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import PostCard from "@/src/components/cards/PostCard";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

function SearchResultsContent() {
    const searchParams = useSearchParams();
    const query = searchParams.get("q") ?? "";
    const trimmedQuery = query.trim();

    const { currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState("posts"); // "posts" | "users"
    const [sortBy, setSortBy] = useState("latest"); // "latest" | "likes" | "relevance"

    const encodedQuery = encodeURIComponent(trimmedQuery);

    const {
        data: posts,
        loading: postLoading,
        loadingMore: postsLoadingMore,
        error: postError,
        hasMore: hasMorePosts,
        loadMore: loadMorePosts,
    } = useInfiniteApiData(
        trimmedQuery ? `/api/posts/search?title=${encodedQuery}` : null,
        { pageSize: 10, enabled: Boolean(trimmedQuery) },
    );

    const sortedPosts = [...posts].sort((a, b) => {
        if (sortBy === "likes") {
            return b.likes - a.likes;
        }
        if (sortBy === "relevance") {
            // Uses authorFollowersCount if backend includes it; otherwise falls back to likes + recency
            const followerDiff =
                (b.authorFollowersCount ?? 0) - (a.authorFollowersCount ?? 0);
            if (followerDiff !== 0) return followerDiff;
            if (b.likes !== a.likes) return b.likes - a.likes;
            return new Date(b.createdDate) - new Date(a.createdDate);
        }
        // "latest"
        return new Date(b.createdDate) - new Date(a.createdDate);
    });

    const {
        data: users,
        loading: userLoading,
        error: userError,
    } = useApiData(
        trimmedQuery ? `/api/users/search?username=${encodedQuery}` : null,
        { initialData: [], enabled: Boolean(trimmedQuery) },
    );

    const loading = activeTab === "posts" ? postLoading : userLoading;
    const error = activeTab === "posts" ? postError : userError;

    if (!trimmedQuery) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Search results
                </h1>
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    Enter a search term to find posts and users.
                </div>
            </section>
        );
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Search results
                </h1>
                <p className="text-sm text-muted-foreground">
                    Showing results for{" "}
                    <span className="font-medium text-foreground">
                        &ldquo;{trimmedQuery}&rdquo;
                    </span>
                </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
                <div className="flex">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTab("posts")}
                        className={`rounded-none border-b-2 px-5 py-2.5 text-sm font-medium ${
                            activeTab === "posts"
                                ? "border-primary text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        Posts
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTab("users")}
                        className={`rounded-none border-b-2 px-5 py-2.5 text-sm font-medium ${
                            activeTab === "users"
                                ? "border-primary text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        Users
                    </Button>
                </div>

                {activeTab === "posts" && (
                    <div className="flex items-center gap-1.5 pb-1.5">
                        {[
                            { value: "latest", label: "Latest" },
                            { value: "likes", label: "Most liked" },
                            { value: "relevance", label: "Most relevant" },
                        ].map((option) => (
                            <Button
                                key={option.value}
                                type="button"
                                variant={
                                    sortBy === option.value
                                        ? "default"
                                        : "outline"
                                }
                                size="xs"
                                onClick={() => setSortBy(option.value)}
                                className="rounded-full px-3"
                            >
                                {option.label}
                            </Button>
                        ))}
                    </div>
                )}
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
                <p className="py-4 text-center text-sm text-muted-foreground">
                    Searching...
                </p>
            )}

            {!loading && activeTab === "posts" && (
                <div className="flex flex-col gap-4">
                    {posts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            No matching posts found.
                        </div>
                    ) : (
                        <>
                            {sortedPosts.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    currentUser={currentUser}
                                    isFullView={false}
                                />
                            ))}

                            {hasMorePosts && (
                                <div className="flex justify-center pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={loadMorePosts}
                                        disabled={postsLoadingMore}
                                        className="rounded-full px-6"
                                    >
                                        {postsLoadingMore
                                            ? "Loading..."
                                            : "Load more"}
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {!loading && activeTab === "users" && (
                <div className="flex flex-col gap-3">
                    {users.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            No matching users found.
                        </div>
                    ) : (
                        users.map((user) => (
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
                                    {user.about && (
                                        <p className="truncate text-xs text-muted-foreground">
                                            {user.about}
                                        </p>
                                    )}
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            )}
        </section>
    );
}

export default function SearchPage() {
    return (
        <Suspense
            fallback={
                <p className="py-10 text-center text-sm text-muted-foreground">
                    Loading search...
                </p>
            }
        >
            <SearchResultsContent />
        </Suspense>
    );
}
