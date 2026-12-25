import PostFeed from "@/src/components/PostFeed";

export default function FollowingPage() {
    // Wire to GET /api/feed/personal
    const posts = [];
    const currentUser = null;

    return (
        <PostFeed
            title="Following"
            description="Latest posts from people you follow."
            posts={posts}
            currentUser={currentUser}
            emptyMessage="Follow people to see their posts here."
        />
    );
}
