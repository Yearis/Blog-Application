/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    Camera,
    Loader2,
    Trash2,
    Upload,
    UserRound,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/src/components/dialogs/ConfirmDialog";
import { apiFetch } from "@/src/lib/api";
import { useAuth } from "@/src/context/AuthContext";
import { useQueryClient } from "@tanstack/react-query";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export default function EditProfilePage() {
    const [initialProfile, setInitialProfile] = useState({
        username: "",
        about: "",
    });
    const [username, setUsername] = useState("");
    const [about, setAbout] = useState("");
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Avatar dialog & upload state
    const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [avatarUploading, setAvatarUploading] = useState(false);
    const [avatarError, setAvatarError] = useState("");
    const [avatarChanged, setAvatarChanged] = useState(false);
    const fileInputRef = useRef(null);

    const { currentUser, refreshUser } = useAuth();
    const router = useRouter();
    const queryClient = useQueryClient();

    useEffect(() => {
        const stored = sessionStorage.getItem("editProfileInitial");
        if (!stored) return;
        try {
            const parsed = JSON.parse(stored);
            const next = {
                username: parsed.username ?? "",
                about: parsed.about ?? "",
            };
            queueMicrotask(() => {
                setInitialProfile(next);
                setUsername(next.username);
                setAbout(next.about);
            });
        } catch {
            // Ignore malformed sessionStorage value
        }
    }, []);

    // Revoke any leftover object URL on unmount
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const currentAvatarUrl =
        currentUser && !currentUser.isBanned && !currentUser.isDeleted
            ? currentUser.avatarUrl || null
            : null;
    const displayedAvatarUrl = previewUrl || currentAvatarUrl;
    const initialLetter =
        (username || currentUser?.username)?.[0]?.toUpperCase() || null;

    const trimmedUsername = username.trim();
    const trimmedAbout = about.trim();

    const usernameChanged = trimmedUsername !== initialProfile.username.trim();
    const aboutChanged = trimmedAbout !== initialProfile.about.trim();
    const hasChanges = usernameChanged || aboutChanged;

    const usernameValid =
        !usernameChanged ||
        (trimmedUsername.length >= 3 && trimmedUsername.length <= 20);
    const aboutValid = trimmedAbout.length <= 250;

    const canSubmit = (hasChanges || avatarChanged) && usernameValid && aboutValid;

    async function handleAvatarFileChange(e) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setAvatarError("");

        if (!ALLOWED_TYPES.has(file.type)) {
            setAvatarError("Only JPEG, PNG, or WebP images are allowed.");
            return;
        }
        if (file.size > MAX_FILE_SIZE) {
            setAvatarError("Image must be 5 MB or smaller.");
            return;
        }

        const localPreview = URL.createObjectURL(file);
        setPreviewUrl(localPreview);
        setAvatarUploading(true);

        try {
            const formData = new FormData();
            formData.append("file", file);

            await apiFetch("/api/users/profile/avatar", {
                method: "POST",
                body: formData,
            });

            await refreshUser();
            if (currentUser?.id) {
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${currentUser.id}`],
                });
            }
            setAvatarChanged(true);
            setSuccess("Profile picture updated. Click Save changes to finish.");
            setAvatarDialogOpen(false);
        } catch (err) {
            setAvatarError(err?.message || "Failed to upload avatar.");
        } finally {
            setAvatarUploading(false);
            setPreviewUrl(null);
            URL.revokeObjectURL(localPreview);
        }
    }

    async function handleRemoveAvatar() {
        if (!currentAvatarUrl || avatarUploading) return;

        setAvatarError("");
        setAvatarUploading(true);
        try {
            await apiFetch("/api/users/profile/avatar", {
                method: "DELETE",
            });

            await refreshUser();
            if (currentUser?.id) {
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${currentUser.id}`],
                });
            }
            setAvatarChanged(true);
            setSuccess("Profile picture removed. Click Save changes to finish.");
            setAvatarDialogOpen(false);
        } catch (err) {
            setAvatarError(err?.message || "Failed to remove avatar.");
        } finally {
            setAvatarUploading(false);
        }
    }

    async function submitProfileUpdate() {
        setError("");
        setSuccess("");
        setSubmitting(true);

        const payload = {};
        if (usernameChanged) payload.username = trimmedUsername;
        if (aboutChanged) payload.about = trimmedAbout;

        try {
            if (hasChanges) {
                await apiFetch("/api/users/profile", {
                    method: "PATCH",
                    body: payload,
                });
            }

            await refreshUser();

            if (currentUser?.id) {
                queryClient.invalidateQueries({
                    queryKey: ["api", `/api/users/${currentUser.id}`],
                });
            }

            const updated = {
                username: trimmedUsername,
                about: trimmedAbout,
            };

            setInitialProfile(updated);
            setAvatarChanged(false);

            sessionStorage.setItem(
                "editProfileInitial",
                JSON.stringify(updated),
            );

            setShowConfirm(false);
            setSuccess("Profile updated.");

            if (currentUser?.id) {
                router.push(`/profile/${currentUser.id}`);
            }
        } catch (err) {
            setShowConfirm(false);
            setError(err?.message || "Failed to update profile.");
        } finally {
            setSubmitting(false);
        }
    }

    function handleSaveClick(e) {
        e.preventDefault();
        if (!canSubmit || submitting) return;

        setError("");
        setSuccess("");
        setShowConfirm(true);
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
            <div className="flex items-center gap-3">
                <Link
                    href={currentUser ? `/profile/${currentUser.id}` : "/"}
                    aria-label="Back to profile"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted"
                >
                    <ArrowLeft className="h-4 w-4" />
                </Link>

                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Edit profile
                    </h1>

                    <p className="text-sm text-muted-foreground">
                        Update your profile picture, username, and bio.
                    </p>
                </div>
            </div>

            <form
                onSubmit={handleSaveClick}
                noValidate
                className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
                {/* Avatar section with small camera button underneath */}
                <div className="flex flex-col items-center gap-2 pb-1">
                    <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-3xl font-semibold text-foreground">
                        {displayedAvatarUrl ? (
                            <img
                                src={displayedAvatarUrl}
                                alt={username || "Profile picture"}
                                className="h-full w-full object-cover"
                            />
                        ) : initialLetter ? (
                            initialLetter
                        ) : (
                            <UserRound className="h-10 w-10 text-muted-foreground" />
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setAvatarError("");
                            setAvatarDialogOpen(true);
                        }}
                        aria-label="Change profile picture"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                        <Camera className="h-3.5 w-3.5" />
                        <span>Change photo</span>
                    </button>
                </div>

                {/* Username */}
                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="edit-username"
                        className="text-sm font-medium text-foreground"
                    >
                        Username
                    </label>

                    <input
                        id="edit-username"
                        type="text"
                        maxLength={20}
                        value={username}
                        onChange={(e) => {
                            setUsername(e.target.value);
                            setShowConfirm(false);
                            setError("");
                            setSuccess("");
                        }}
                        placeholder="Your username"
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                    />

                    <div className="flex items-center justify-between text-xs">
                        {!usernameValid ? (
                            <span className="text-destructive">
                                Username must be between 3 and 20 characters.
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                3–20 characters
                            </span>
                        )}
                        <span className="text-muted-foreground">
                            {username.length}/20
                        </span>
                    </div>
                </div>

                {/* About */}
                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="edit-about"
                        className="text-sm font-medium text-foreground"
                    >
                        About
                    </label>

                    <textarea
                        id="edit-about"
                        rows={4}
                        maxLength={250}
                        value={about}
                        onChange={(e) => {
                            setAbout(e.target.value);
                            setShowConfirm(false);
                            setError("");
                            setSuccess("");
                        }}
                        placeholder="Tell people a little about yourself..."
                        className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                    />

                    <div className="flex justify-end text-xs text-muted-foreground">
                        {about.length}/250
                    </div>
                </div>

                {error && (
                    <p
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                    >
                        {error}
                    </p>
                )}

                {success && (
                    <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        {success}
                    </p>
                )}

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={!canSubmit || submitting}
                        className="rounded-full px-6"
                    >
                        {submitting ? "Saving..." : "Save changes"}
                    </Button>
                </div>
            </form>

            <ConfirmDialog
                open={showConfirm}
                title="Save profile changes?"
                description="Your updated profile details will be visible to other users."
                confirmLabel={submitting ? "Saving..." : "Confirm save"}
                cancelLabel="Cancel"
                loading={submitting}
                onConfirm={submitProfileUpdate}
                onCancel={() => setShowConfirm(false)}
            />

            {/* Avatar Upload / Remove Dialog */}
            {avatarDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-foreground">
                                Profile picture
                            </h2>
                            <button
                                type="button"
                                disabled={avatarUploading}
                                onClick={() => setAvatarDialogOpen(false)}
                                aria-label="Close dialog"
                                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mb-4 flex justify-center">
                            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-4xl font-semibold text-foreground">
                                {displayedAvatarUrl ? (
                                    <img
                                        src={displayedAvatarUrl}
                                        alt="Avatar preview"
                                        className="h-full w-full object-cover"
                                    />
                                ) : initialLetter ? (
                                    initialLetter
                                ) : (
                                    <UserRound className="h-12 w-12 text-muted-foreground" />
                                )}
                            </div>
                        </div>

                        {avatarError && (
                            <p
                                role="alert"
                                className="mb-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                            >
                                {avatarError}
                            </p>
                        )}

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleAvatarFileChange}
                            className="hidden"
                        />

                        <div className="flex flex-col gap-2">
                            <Button
                                type="button"
                                disabled={avatarUploading}
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full rounded-full"
                            >
                                {avatarUploading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Upload className="h-4 w-4" />
                                )}
                                <span>
                                    {avatarUploading
                                        ? "Uploading..."
                                        : "Upload picture"}
                                </span>
                            </Button>

                            {currentAvatarUrl && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={avatarUploading}
                                    onClick={handleRemoveAvatar}
                                    className="w-full rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    <span>Remove picture</span>
                                </Button>
                            )}
                        </div>

                        <p className="mt-3 text-center text-xs text-muted-foreground">
                            JPEG, PNG, or WebP · Max 5 MB
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
}
