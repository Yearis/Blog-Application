import ProfileView from "@/src/components/ProfileView";

export default async function UserProfilePage({ params }) {
    const { id } = await params;

    // Wire to GET /api/users/{id} and GET /api/users/{id}/posts
    // Pass currentUser from AuthContext so owner vs visitor actions render correctly
    void id;

    return (
        <ProfileView
            profile={null}
            currentUser={null}
            posts={[]}
            comments={[]}
        />
    );
}
