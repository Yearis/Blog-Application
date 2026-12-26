"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import FollowListView from "@/src/components/FollowListView";
import { useApiData } from "@/src/hooks/useApiData";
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
        error: followersError,
    } = useApiData(`/api/users/${targetUserId}/followers`, {
        initialData: [],
        enabled: Boolean(currentUser && targetUserId),
    });

    const {
        data: following,
        loading: followingLoading,
        error: followingError,
    } = useApiData(`/api/users/${targetUserId}/following`, {
        initialData: [],
        enabled: Boolean(currentUser && targetUserId),
    });

    const backHref = targetUserId ? `/profile/${targetUserId}` : "/";

    return (
        <FollowListView
            initialTab={tab}
            backHref={backHref}
            followers={followers}
            following={following}
            loading={followersLoading || followingLoading}
            error={followersError || followingError}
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
