"use client";

import PostCard from "@/src/components/cards/PostCard";
import CommentSection from "@/src/components/CommentSection";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";
import { use } from "react";

export default function PostPage({ params }) {
    const { id } = use(params);

    const { currentUser } = useAuth();

    const { data: post, loading, error } = useApiData(`/api/posts/${id}`);

    if (loading) {
        return <Spinner label="Loading post..." className="py-16" />;
    }

    if (error) {
        return <p>{error}</p>;
    }

    if (!post) {
        return <p>Post not found.</p>;
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
            <PostCard post={post} currentUser={currentUser} isFullView={true} />

            <CommentSection postId={post.id} currentUser={currentUser} />
        </section>
    );
}
