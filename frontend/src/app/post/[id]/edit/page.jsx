"use client";

import { use } from "react";
import PostForm from "@/src/components/forms/PostForm";
import ForbiddenView from "@/src/components/ForbiddenView";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";

export default function PostEdit({ params }) {
    const { id } = use(params);
    const { currentUser, loading: authLoading } = useAuth();

    const { data: post, loading, error } = useApiData(`/api/posts/${id}`);

    if (authLoading || loading) {
        return <Spinner label="Loading post..." className="py-16" />;
    }

    if (error) {
        return (
            <section className="mx-auto w-full max-w-2xl px-4 py-8">
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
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

    if (!currentUser || currentUser.id !== post.authorId) {
        return (
            <ForbiddenView
                title="You don't have permission to edit this post"
                description="Only the author of this post can make changes to it."
            />
        );
    }

    return (
        <PostForm
            isEditing={true}
            postId={post.id}
            initialTitle={post.title}
            initialContent={post.content}
        />
    );
}
