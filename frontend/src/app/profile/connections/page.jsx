"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import FollowListView from "@/src/components/FollowListView";
import { useInfiniteApiData } from "@/src/hooks/useInfiniteApiData";
import { useAuth } from "@/src/context/AuthContext";

function ConnectionsContent() {
    const searchParams = useSearchParams();
    const tab = searchParams.get("tab") ?? "followers";
    const userId = searchParams.get("userId");

    const { currentUser } = useAuth();
    const targetUserId = userId || currentUser?.id;

    const {
        data: followers,
        loading: followersLoading,
        loadingMore: followersLoadingMore,
        error: followersError,
        hasMore: hasMoreFollowers,
        loadMore: loadMoreFollowers,
    } = useInfiniteApiData(
        targetUserId ? `/api/users/${targetUserId}/followers` : null,
        {
            pageSize: 10,
            enabled: Boolean(currentUser && targetUserId),
        },
    );

    const {
        data: following,
        loading: followingLoading,
        loadingMore: followingLoadingMore,
        error: followingError,
        hasMore: hasMoreFollowing,
        loadMore: loadMoreFollowing,
    } = useInfiniteApiData(
        targetUserId ? `/api/users/${targetUserId}/following` : null,
        {
            pageSize: 10,
            enabled: Boolean(currentUser && targetUserId),
        },
    );

    const backHref = targetUserId ? `/profile/${targetUserId}` : "/";

    return (
        <FollowListView
            initialTab={tab}
            backHref={backHref}
            followers={followers}
            following={following}
            loading={followersLoading || followingLoading}
            error={followersError || followingError}
            hasMoreFollowers={hasMoreFollowers}
            followersLoadingMore={followersLoadingMore}
            onLoadMoreFollowers={loadMoreFollowers}
            hasMoreFollowing={hasMoreFollowing}
            followingLoadingMore={followingLoadingMore}
            onLoadMoreFollowing={loadMoreFollowing}
        />
    );
}

export default function ProfileConnectionsPage() {
    return (
        <Suspense
            fallback={
                <p className="py-10 text-center text-sm text-muted-foreground">
                    Loading...
                </p>
            }
        >
            <ConnectionsContent />
        </Suspense>
    );
}
