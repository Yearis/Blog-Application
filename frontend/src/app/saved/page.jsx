"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import PostCard from "@/src/components/cards/PostCard";
import CommentCard from "@/src/components/cards/CommentCard";

function SavedList({
    posts = [],
    comments = [],
    currentUser = null,
    loading = false,
    error = "",
}) {
    const [activeTab, setActiveTab] = useState("posts"); // "posts" | "comments"

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Saved
                </h1>
                <p className="text-sm text-muted-foreground">
                    Your private bookmarked posts and comments.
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
                    onClick={() => setActiveTab("comments")}
                    className={`rounded-none border-b-2 px-5 py-2.5 text-sm font-medium ${
                        activeTab === "comments"
                            ? "border-primary text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                >
                    Comments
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
                    Loading...
                </p>
            )}

            {!loading && activeTab === "posts" && (
                <div className="flex flex-col gap-4">
                    {posts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            No saved posts yet.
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

            {!loading && activeTab === "comments" && (
                <div className="flex flex-col gap-4">
                    {comments.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            No saved comments yet.
                        </div>
                    ) : (
                        comments.map((comment) => (
                            <div
                                key={comment.id}
                                className="rounded-xl border border-border bg-card p-4 shadow-sm"
                            >
                                <CommentCard
                                    comment={comment}
                                    currentUser={currentUser}
                                />
                            </div>
                        ))
                    )}
                </div>
            )}
        </section>
    );
}

export default function SavedPage() {
    // Wire to GET /api/users/{userId}/saved-posts and /saved-comments
    return <SavedList posts={[]} comments={[]} currentUser={null} />;
}
