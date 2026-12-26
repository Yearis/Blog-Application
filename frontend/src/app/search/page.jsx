"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import PostCard from "@/src/components/cards/PostCard";
import { useAuth } from "@/src/context/AuthContext";
import { apiFetch } from "@/src/lib/api";

function SearchResultsContent() {
    const searchParams = useSearchParams();
    const query = searchParams.get("q") ?? "";
    const trimmedQuery = query.trim();

    const { currentUser } = useAuth();

    const [activeTab, setActiveTab] = useState("posts"); // "posts" | "users"

    const [posts, setPosts] = useState([]);
    const [postLoading, setPostLoading] = useState(true);
    const [postError, setPostError] = useState(null);

    const [users, setUsers] = useState([]);
    const [userLoading, setUserLoading] = useState(true);
    const [userError, setUserError] = useState(null);

    useEffect(() => {
        if (!trimmedQuery) return;

        let postCancelled = false;
        let userCancelled = false;

        async function fetchPosts() {
            setPostLoading(true);
            setPostError(null);

            try {
                const data = await apiFetch(
                    `/api/posts/search?title=${encodeURIComponent(trimmedQuery)}`,
                );

                if (!postCancelled) {
                    setPosts(data);
                }
            } catch (err) {
                if (!postCancelled) {
                    setPosts([]);
                    setPostError(err.message || "Failed to search posts.");
                }
            } finally {
                if (!postCancelled) {
                    setPostLoading(false);
                }
            }
        }

        async function fetchUsers() {
            setUserLoading(true);
            setUserError(null);

            try {
                const data = await apiFetch(
                    `/api/users/search?username=${encodeURIComponent(trimmedQuery)}`,
                );

                if (!userCancelled) {
                    setUsers(data);
                }
            } catch (err) {
                if (!userCancelled) {
                    setUsers([]);
                    setUserError(err.message || "Failed to search users.");
                }
            } finally {
                if (!userCancelled) {
                    setUserLoading(false);
                }
            }
        }

        fetchPosts();
        fetchUsers();

        return () => {
            postCancelled = true;
            userCancelled = true;
        };
    }, [trimmedQuery]);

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

            <div className="flex border-b border-border">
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
                        posts.map((post) => (
                            <PostCard
                                key={post.id}
                                post={post}
                                currentUser={currentUser}
                                isFullView={false}
                            />
                        ))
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
