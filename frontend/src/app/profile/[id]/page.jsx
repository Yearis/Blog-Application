"use client";

import { use } from "react";
import ProfileView from "@/src/components/ProfileView";
import { useApiData } from "@/src/hooks/useApiData";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";

export default function UserProfilePage({ params }) {
    const { id } = use(params);

    const {
        data: profile,
        loading: profileLoading,
        error: profileError,
    } = useApiData(`/api/users/${id}`, { initialData: null });

    const {
        data: posts,
        loadingMore: postsLoadingMore,
        hasMore: hasMorePosts,
        loadMore: loadMorePosts,
    } = useInfiniteApiData(`/api/users/${id}/posts`, {
        pageSize: 10,
    });

    const {
        data: comments,
        loadingMore: commentsLoadingMore,
        hasMore: hasMoreComments,
        loadMore: loadMoreComments,
    } = useInfiniteApiData(`/api/users/${id}/comments`, {
        pageSize: 10,
    });

    if (profileLoading) {
        return (
            <p className="py-16 text-center text-sm text-muted-foreground">
                Loading profile...
            </p>
        );
    }

    if (profileError && !profile) {
        return (
            <p
                role="alert"
                className="mx-auto mt-10 max-w-2xl rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
            >
                {profileError}
            </p>
        );
    }

    return (
        <ProfileView
            profile={profile}
            posts={posts}
            comments={comments}
            hasMorePosts={hasMorePosts}
            postsLoadingMore={postsLoadingMore}
            onLoadMorePosts={loadMorePosts}
            hasMoreComments={hasMoreComments}
            commentsLoadingMore={commentsLoadingMore}
            onLoadMoreComments={loadMoreComments}
        />
    );
}
