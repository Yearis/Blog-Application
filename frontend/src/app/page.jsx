import PostFeed from "@/src/components/PostFeed";

export default function HomePage() {
    // Wire to GET /api/feed/recommendations (logged in) or GET /api/feed/global (logged out)
    const posts = [];
    const currentUser = null;

    return (
        <PostFeed
            title="Home"
            posts={posts}
            currentUser={currentUser}
            emptyMessage="No posts in your feed yet."
        />
    );
}
