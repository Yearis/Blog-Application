"use client";

import { use } from "react";
import ProfileView from "@/src/components/ProfileView";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";

export default function UserProfilePage({ params }) {
    const { id } = use(params);
    const { currentUser } = useAuth();

    const {
        data: profile,
        loading: profileLoading,
        error: profileError,
    } = useApiData(`/api/users/${id}`, { initialData: null });

    const { data: posts } = useApiData(`/api/users/${id}/posts`, {
        initialData: [],
    });

    const { data: comments } = useApiData(`/api/users/${id}/comments`, {
        initialData: [],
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
            currentUser={currentUser}
            posts={posts ?? []}
            comments={comments ?? []}
        />
    );
}
