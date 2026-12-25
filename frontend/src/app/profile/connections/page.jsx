"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import FollowListView from "@/src/components/FollowListView";

function ConnectionsContent() {
    const searchParams = useSearchParams();
    const tab = searchParams.get("tab") ?? "followers";

    // Wire to GET /api/follow/{userId}/followers and GET /api/follow/{userId}/following
    return (
        <FollowListView
            initialTab={tab}
            backHref="/profile"
            followers={[]}
            following={[]}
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
