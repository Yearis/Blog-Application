"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Pencil,
    Forward,
    Check,
    UserRound,
    History,
    Heart,
    Bookmark,
    ArrowBigUp,
    Calendar,
    FileText,
    MessageSquare,
    UserPlus,
    UserCheck,
    Bell,
    BellOff,
    Ban,
    ShieldCheck,
    RotateCcw,
    EyeOff,
    Loader2,
    Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ReportButton from "@/src/components/buttons/ReportButton";
import PostCard from "@/src/components/cards/PostCard";
import { formatRelativeTime } from "@/src/lib/formatDate";
import { isAdminUser } from "@/src/lib/roles";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../lib/api";
import { useQueryClient } from "@tanstack/react-query";

function formatAccountAge(joinedDate) {
    const relative = formatRelativeTime(joinedDate);
    return relative ? relative.replace(" ago", "") : "—";
}

export default function ProfileView({
    profile,
    posts = [],
    comments = [],
    hasMorePosts = false,
    postsLoadingMore = false,
    onLoadMorePosts = null,
    hasMoreComments = false,
    commentsLoadingMore = false,
    onLoadMoreComments = null,
}) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState("posts"); // "posts" | "comments" | "about"
    const [copied, setCopied] = useState(false);
    // Holds temporary optimistic state only while follow/mute requests are in flight
    const [optimisticState, setOptimisticState] = useState(null);
    const [followLoading, setFollowLoading] = useState(false);
    const [muteLoading, setMuteLoading] = useState(false);
    const [adminActionLoading, setAdminActionLoading] = useState(false);

    const isAdmin = isAdminUser(currentUser);

    if (!profile || (profile.isDeleted && !isAdmin)) {
        return (
            <section className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <UserRound className="h-7 w-7" />
                </div>

                <h1 className="text-xl font-semibold text-foreground">
                    Account not available
                </h1>

                <p className="mt-1 text-sm text-muted-foreground">
                    This profile may have been deleted or does not exist.
                </p>

                <Link
                    href="/"
                    className="mt-5 inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
                >
                    Back to Home
                </Link>
            </section>
        );
    }

    const isOwner = currentUser?.id === profile.id;
    const postsVisible = profile.postsVisible !== false;
    const commentsVisible = profile.commentsVisible !== false;

    const isFollowing =
        optimisticState?.isFollowing ?? Boolean(profile.isFollowing);
    const isMuted = optimisticState?.isMuted ?? Boolean(profile.isMuted);
    const displayedFollowers =
        optimisticState?.followersCount ?? profile.followersCount;

    async function handleToggleFollow() {
        if (!currentUser) {
            router.push("/login");
            return;
        }
        if (followLoading) return;

        const nextFollowing = !isFollowing;
        const nextMuted = nextFollowing ? isMuted : false;
        const nextCount = Math.max(
            0,
            displayedFollowers + (nextFollowing ? 1 : -1),
        );

        setFollowLoading(true);
        setOptimisticState({
            isFollowing: nextFollowing,
            isMuted: nextMuted,
            followersCount: nextCount,
        });

        try {
            await apiFetch(`/api/users/${profile.id}/follow`, {
                method: "POST",
            });

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${profile.id}`],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/personal"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${profile.id}/followers`],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${currentUser.id}/following`],
                }),
            ]);
        } finally {
            setOptimisticState(null);
            setFollowLoading(false);
        }
    }

    async function handleToggleMute() {
        if (!currentUser) {
            router.push("/login");
            return;
        }
        if (muteLoading) return;

        const nextMuted = !isMuted;
        setMuteLoading(true);
        setOptimisticState({
            isFollowing,
            isMuted: nextMuted,
            followersCount: displayedFollowers,
        });

        try {
            await apiFetch(`/api/users/${profile.id}/mute`, {
                method: "PATCH",
            });

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${profile.id}`],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["api", "/api/feed/personal"],
                }),
            ]);
        } finally {
            setOptimisticState(null);
            setMuteLoading(false);
        }
    }

    function handleEditProfile() {
        sessionStorage.setItem(
            "editProfileInitial",
            JSON.stringify({
                username: profile.username ?? "",
                about: profile.about ?? "",
            }),
        );
        router.push("/profile/edit");
    }

    async function handleBanToggle() {
        if (!isAdmin || adminActionLoading) return;

        setAdminActionLoading(true);
        try {
            const action = profile.isBanned ? "unban" : "ban";
            await apiFetch(`/api/admin/users/${profile.id}/${action}`, {
                method: "PUT",
            });
            await queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${profile.id}`],
            });
        } finally {
            setAdminActionLoading(false);
        }
    }

    async function handleRestoreUser() {
        if (!isAdmin || adminActionLoading) return;

        setAdminActionLoading(true);
        try {
            await apiFetch(`/api/admin/users/${profile.id}/restore`, {
                method: "PUT",
            });
            await queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${profile.id}`],
            });
        } finally {
            setAdminActionLoading(false);
        }
    }

    const mostLikedPost =
        posts.length > 0
            ? [...posts].sort((a, b) => b.likes - a.likes)[0]
            : null;

    const mostLikedComment =
        comments.length > 0
            ? [...comments].sort((a, b) => b.likes - a.likes)[0]
            : null;

    async function handleShare() {
        try {
            const url = `${window.location.origin}/profile/${profile.id}`;
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard may be unavailable
        }
    }

    const tabs = [
        { id: "posts", label: "Posts" },
        { id: "comments", label: "Comments" },
        { id: "about", label: "About" },
    ];

    const quickLinks = [
        { label: "History", href: "/history", icon: History },
        { label: "Likes", href: "/liked", icon: Heart },
        { label: "Saved", href: "/saved", icon: Bookmark },
    ];

    return (
        <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
            {/* Profile Header Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3">
                    {/* Top row: Avatar on left; Name + action icons + stacked stats on right */}
                    <div className="flex items-center gap-4">
                        <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-2xl font-semibold text-foreground sm:h-20 sm:w-20">
                            {profile.username?.[0]?.toUpperCase() || (
                                <UserRound className="h-8 w-8" />
                            )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                                <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                                    {profile.username}
                                </h1>

                                {/* Top-right actions */}
                                <div className="flex shrink-0 items-center gap-1.5">
                        {isOwner ? (
                            <>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    nativeButton={false}
                                    aria-label="Settings"
                                    className="rounded-full md:hidden"
                                    render={<Link href="/settings" />}
                                >
                                    <Settings className="h-4 w-4" />
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={handleEditProfile}
                                    aria-label="Edit profile"
                                    className="rounded-full"
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button
                                    type="button"
                                    variant={
                                        isFollowing ? "outline" : "default"
                                    }
                                    size="sm"
                                    onClick={handleToggleFollow}
                                    aria-pressed={isFollowing}
                                    className={`rounded-full px-3 ${
                                        isFollowing
                                            ? "border-border bg-secondary text-foreground hover:bg-secondary/80"
                                            : ""
                                    }`}
                                >
                                    {isFollowing ? (
                                        <>
                                            <UserCheck className="h-4 w-4" />
                                            <span>Following</span>
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus className="h-4 w-4" />
                                            <span>Follow</span>
                                        </>
                                    )}
                                </Button>

                                {isFollowing && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleToggleMute}
                                        aria-pressed={isMuted}
                                        aria-label={
                                            isMuted
                                                ? "Unmute user"
                                                : "Mute user"
                                        }
                                        className={`rounded-full px-3 ${
                                            isMuted
                                                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
                                                : ""
                                        }`}
                                    >
                                        {isMuted ? (
                                            <>
                                                <BellOff className="h-4 w-4" />
                                                <span>Muted</span>
                                            </>
                                        ) : (
                                            <>
                                                <Bell className="h-4 w-4" />
                                                <span>Mute</span>
                                            </>
                                        )}
                                    </Button>
                                )}

                                <ReportButton
                                    endpoint={`/api/users/${profile.id}/report`}
                                    variant="outline"
                                    size="sm"
                                    className="rounded-full px-3"
                                />

                                {isAdmin && (
                                    <>
                                        {profile.isDeleted && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={handleRestoreUser}
                                                disabled={adminActionLoading}
                                                className="rounded-full border-emerald-500/40 px-3 text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                                            >
                                                {adminActionLoading ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <RotateCcw className="h-4 w-4" />
                                                )}
                                                <span>Restore</span>
                                            </Button>
                                        )}

                                        <Button
                                            type="button"
                                            variant={
                                                profile.isBanned
                                                    ? "outline"
                                                    : "destructive"
                                            }
                                            size="sm"
                                            onClick={handleBanToggle}
                                            disabled={adminActionLoading}
                                            className="rounded-full px-3"
                                        >
                                            {adminActionLoading ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : profile.isBanned ? (
                                                <ShieldCheck className="h-4 w-4" />
                                            ) : (
                                                <Ban className="h-4 w-4" />
                                            )}
                                            <span>
                                                {profile.isBanned
                                                    ? "Unban"
                                                    : "Ban"}
                                            </span>
                                        </Button>
                                    </>
                                )}
                            </>
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={handleShare}
                            aria-label={copied ? "Link copied" : "Share profile"}
                            title={copied ? "Copied!" : "Share profile"}
                            className="rounded-full"
                        >
                            {copied ? (
                                <Check className="h-4 w-4 text-emerald-600" />
                            ) : (
                                <Forward className="h-4 w-4" />
                            )}
                        </Button>
                            </div>
                            </div>

                            {/* Instagram-style 3-column stacked stats */}
                            <div className="grid grid-cols-3 gap-2 text-left sm:flex sm:items-center sm:gap-8">
                                <div>
                                    <p className="text-sm font-semibold leading-tight text-foreground sm:text-base">
                                        {posts.length}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        posts
                                    </p>
                                </div>

                                <Link
                                    href={`/profile/connections?userId=${profile.id}&tab=followers`}
                                    className="transition-opacity hover:opacity-80"
                                >
                                    <p className="text-sm font-semibold leading-tight text-foreground sm:text-base">
                                        {displayedFollowers}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        followers
                                    </p>
                                </Link>

                                <Link
                                    href={`/profile/connections?userId=${profile.id}&tab=following`}
                                    className="transition-opacity hover:opacity-80"
                                >
                                    <p className="text-sm font-semibold leading-tight text-foreground sm:text-base">
                                        {profile.followingCount}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        following
                                    </p>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* About section under avatar & name */}
                {profile.about && (
                    <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                        {profile.about}
                    </p>
                )}
            </div>

            {/* Horizontal Tab Bar */}
            <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-border/70 bg-secondary/50 p-1">
                {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                                isActive
                                    ? "bg-card text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            {activeTab === "posts" && (
                <div className="flex flex-col gap-4">
                    {!postsVisible && !isOwner && !isAdmin ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            <EyeOff className="mb-2 h-5 w-5" />
                            <span>This user has hidden their posts.</span>
                        </div>
                    ) : (
                        <>
                            {!postsVisible && (isOwner || isAdmin) && (
                                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground">
                                    <EyeOff className="h-3.5 w-3.5" />
                                    Hidden from public
                                </p>
                            )}

                            {posts.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                                    No posts yet.
                                </p>
                            ) : (
                                <>
                                    {posts.map((post) => (
                                        <PostCard
                                            key={post.id}
                                            post={post}
                                            currentUser={currentUser}
                                            isFullView={false}
                                        />
                                    ))}

                                    {hasMorePosts && onLoadMorePosts && (
                                        <div className="flex justify-center pt-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={onLoadMorePosts}
                                                disabled={postsLoadingMore}
                                                className="rounded-full px-6"
                                            >
                                                {postsLoadingMore
                                                    ? "Loading..."
                                                    : "Load more"}
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </div>
            )}

            {activeTab === "comments" && (
                <div className="flex flex-col gap-3">
                    {!commentsVisible && !isOwner && !isAdmin ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            <EyeOff className="mb-2 h-5 w-5" />
                            <span>This user has hidden their comments.</span>
                        </div>
                    ) : (
                        <>
                            {!commentsVisible && (isOwner || isAdmin) && (
                                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground">
                                    <EyeOff className="h-3.5 w-3.5" />
                                    Hidden from public
                                </p>
                            )}

                            {comments.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                                    No comments yet.
                                </p>
                            ) : (
                                <>
                                    {comments.map((comment) => (
                                        <Link
                                            key={comment.id}
                                            href={`/post/${comment.postId}#comments`}
                                            className="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-muted/40"
                                        >
                                            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                                <span>
                                                    Commented{" "}
                                                    {formatRelativeTime(
                                                        comment.createdDate,
                                                    )}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <ArrowBigUp className="h-3.5 w-3.5" />
                                                    {comment.likes}
                                                </span>
                                            </div>
                                            <p className="line-clamp-3 whitespace-pre-line text-sm text-foreground/90">
                                                {comment.body}
                                            </p>
                                        </Link>
                                    ))}

                                    {hasMoreComments && onLoadMoreComments && (
                                        <div className="flex justify-center pt-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={onLoadMoreComments}
                                                disabled={commentsLoadingMore}
                                                className="rounded-full px-6"
                                            >
                                                {commentsLoadingMore
                                                    ? "Loading..."
                                                    : "Load more"}
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </div>
            )}

            {activeTab === "about" && (
                <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 shadow-sm">
                    {/* About text */}
                    <div>
                        <h2 className="mb-1.5 text-sm font-semibold text-foreground">
                            About
                        </h2>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                            {profile.about || "No bio yet."}
                        </p>
                    </div>

                    {/* Account age + counts */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-lg border border-border bg-secondary/40 p-4">
                            <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5" />
                                Account age
                            </div>
                            <p className="text-lg font-semibold text-foreground">
                                {formatAccountAge(profile.joinedDate)}
                            </p>
                        </div>

                        <div className="rounded-lg border border-border bg-secondary/40 p-4">
                            <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <FileText className="h-3.5 w-3.5" />
                                Posts
                            </div>
                            <p className="text-lg font-semibold text-foreground">
                                {posts.length}
                            </p>
                        </div>

                        <div className="rounded-lg border border-border bg-secondary/40 p-4">
                            <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <MessageSquare className="h-3.5 w-3.5" />
                                Comments
                            </div>
                            <p className="text-lg font-semibold text-foreground">
                                {comments.length}
                            </p>
                        </div>
                    </div>

                    {/* Most liked post & comment links */}
                    <div className="flex flex-col gap-3 border-t border-border pt-4">
                        <div className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-muted-foreground">
                                Most liked post
                            </span>
                            {mostLikedPost ? (
                                <Link
                                    href={`/post/${mostLikedPost.id}`}
                                    className="inline-flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    <span className="truncate">
                                        {mostLikedPost.title}
                                    </span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {mostLikedPost.likes} likes
                                    </span>
                                </Link>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    No posts yet.
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-muted-foreground">
                                Most liked comment
                            </span>
                            {mostLikedComment ? (
                                <Link
                                    href={`/post/${mostLikedComment.postId}#comments`}
                                    className="inline-flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    <span className="truncate">
                                        {mostLikedComment.body}
                                    </span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {mostLikedComment.likes} likes
                                    </span>
                                </Link>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    No comments yet.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Small vertical list of private links (owner only) */}
                    {isOwner && (
                        <div className="border-t border-border pt-4">
                            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Your Activity
                            </h3>
                            <nav className="flex flex-col gap-1">
                                {quickLinks.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                        >
                                            <Icon className="h-4 w-4 text-muted-foreground" />
                                            <span>{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
