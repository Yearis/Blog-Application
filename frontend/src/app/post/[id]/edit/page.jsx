"use client";

import PostForm from "@/src/components/forms/PostForm";

import { use } from "react";
import { useApiData } from "@/src/hooks/useApiData";

export default function PostEdit({ params }) {
    const { id } = use(params);

    const { data: post, loading, error } = useApiData(`/api/posts/${id}`);

    if (loading) {
        return <p>Loading post...</p>;
    }

    if (error) {
        return <p>{error}</p>;
    }

    if (!post) {
        return <p>Post not found.</p>;
    }

    // inital title and content to be added at logic
    return (
        <PostForm
            isEditing={true}
            postId={post.id}
            initialTitle={post.title}
            initialContent={post.content}
        />
    );
}
