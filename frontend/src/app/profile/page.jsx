import ProfileView from "@/src/components/ProfileView";

export default function ProfilePage() {
    // Mock current user — flip id to 2 to test non-owner view,
    // or set mockProfile.isDeleted = true to test deleted account state
    const mockCurrentUser = {
        id: 1,
        username: "yearis",
    };

    // Mock profile matching UserProfileResponse.java
    const mockProfile = {
        id: 1,
        username: "yearis",
        about: "Hey there! Building a full-stack blog platform with Spring Boot, Qdrant, and Next.js.",
        joinedDate: new Date(
            Date.now() - 210 * 24 * 60 * 60 * 1000,
        ).toISOString(),
        followersCount: 128,
        followingCount: 42,
        isDeleted: false,
    };

    const mockPosts = [
        {
            id: 1,
            title: "Building a Full-Stack Blog with Spring Boot and Next.js",
            content:
                "Sharing how I connected a stateless JWT Spring Boot backend with Qdrant vector recommendations and a Next.js App Router frontend.",
            createdDate: new Date(
                Date.now() - 2 * 60 * 60 * 1000,
            ).toISOString(),
            isEdited: true,
            likes: 42,
            commentsCount: 7,
            authorId: 1,
            authorName: "yearis",
        },
        {
            id: 2,
            title: "Why Soft Deletes Keep Comment Threads Readable",
            content:
                "Instead of wiping out a whole reply tree when someone deletes a comment, severing the author and replacing the body keeps the discussion intact.",
            createdDate: new Date(
                Date.now() - 3 * 24 * 60 * 60 * 1000,
            ).toISOString(),
            isEdited: false,
            likes: 19,
            commentsCount: 3,
            authorId: 1,
            authorName: "yearis",
        },
    ];

    const mockComments = [
        {
            id: 102,
            body: "Agreed! Collapsing a thread with the minus button keeps long discussions super tidy.",
            createdDate: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
            isEdited: true,
            likes: 16,
            authorId: 1,
            authorName: "yearis",
            postId: 1,
            parentId: 101,
        },
        {
            id: 108,
            body: "Next up is wiring the real SSE notifications stream!",
            createdDate: new Date(
                Date.now() - 2 * 24 * 60 * 60 * 1000,
            ).toISOString(),
            isEdited: false,
            likes: 5,
            authorId: 1,
            authorName: "yearis",
            postId: 2,
            parentId: null,
        },
    ];

    return (
        <ProfileView
            profile={mockProfile}
            currentUser={mockCurrentUser}
            posts={mockPosts}
            comments={mockComments}
        />
    );
}
