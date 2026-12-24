import PostCard from "@/src/components/PostCard";

export default async function PostPage({ params }) {
    const { id } = await params;

    // Temporary mock user — change id to 2 to preview non-owner (Report) view
    const mockCurrentUser = {
        id: 1,
        username: "yearis",
    };

    // Temporary mock post matching PostResponse DTO
    const mockPost = {
        id: Number(id) || 1,
        title: "Building a Full-Stack Blog with Spring Boot and Next.js",
        content: `This is a full post preview inside the [id] dynamic route.

Right now it uses mock data shaped exactly like PostResponse.java so we can swap it out for a real fetch("/blog-application/api/posts/${id}") call once we connect the backend.

Try clicking the upvote/downvote arrows, Share button, or flipping mockCurrentUser.id to see Edit/Delete swap to Report!`,
        createdDate: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        isEdited: true,
        likes: 42,
        commentsCount: 7,
        authorId: 1,
        authorName: "yearis",
    };

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
            <PostCard
                post={mockPost}
                currentUser={mockCurrentUser}
                isFullView={true}
            />

            {/* Comments section placeholder */}
            <div
                id="comments"
                className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground"
            >
                Comments section goes here next.
            </div>
        </section>
    );
}
