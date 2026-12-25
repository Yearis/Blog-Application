import PostFeed from "@/src/components/PostFeed";

export default function HistoryPage() {
    // Wire to GET /api/feed/history
    const posts = [];
    const currentUser = null;

    return (
        <PostFeed
            title="History"
            description="Posts you've recently viewed."
            posts={posts}
            currentUser={currentUser}
            emptyMessage="Your reading history is empty."
        />
    );
}
