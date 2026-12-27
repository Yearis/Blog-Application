"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PostCard from "@/src/components/cards/PostCard";
import CommentCard from "@/src/components/cards/CommentCard";
import CommentSection from "@/src/components/CommentSection";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";

export default function SingleCommentPage({ params }) {
    const { id, commentId } = use(params);
    const { currentUser } = useAuth();
    const targetRef = useRef(null);
    const [highlighted, setHighlighted] = useState(true);

    const {
        data: post,
        loading: postLoading,
        error: postError,
    } = useApiData(`/api/posts/${id}`, { initialData: null });

    const {
        data: comment,
        loading: commentLoading,
        error: commentError,
    } = useApiData(`/api/posts/${id}/comments/${commentId}`, {
        initialData: null,
    });

    useEffect(() => {
        if (!comment) return;

        targetRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });

        const timer = setTimeout(() => setHighlighted(false), 3000);
        return () => clearTimeout(timer);
    }, [comment]);

    if (postLoading || commentLoading) {
        return <Spinner label="Loading comment..." className="py-16" />;
    }

    if (postError || commentError) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-8">
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {commentError || postError}
                </p>
                <Link
                    href={`/post/${id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to post</span>
                </Link>
            </section>
        );
    }

    if (!post) {
        return (
            <section className="mx-auto w-full max-w-2xl px-4 py-8 text-sm text-muted-foreground">
                Post not found.
            </section>
        );
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
            <PostCard post={post} currentUser={currentUser} isFullView={true} />

            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Focused comment
                    </p>
                    <Link
                        href={`/post/${post.id}#comments`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>View full thread</span>
                    </Link>
                </div>

                {comment ? (
                    <div
                        ref={targetRef}
                        className={`rounded-xl p-2 transition-colors duration-700 ${
                            highlighted
                                ? "bg-amber-500/15 ring-1 ring-amber-500/40"
                                : "bg-transparent"
                        }`}
                    >
                        <CommentCard
                            comment={comment}
                            currentUser={currentUser}
                        />
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Comment not found.
                    </p>
                )}
            </div>

            <CommentSection postId={post.id} currentUser={currentUser} />
        </section>
    );
}
