"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/src/lib/api";
import { useAuth } from "@/src/context/AuthContext";
import { useQueryClient } from "@tanstack/react-query";

export default function EditProfilePage() {
    // Initial snapshot from ProfileView's Edit button (or later from AuthContext)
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

    const { currentUser, refreshUser } = useAuth();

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
            setInitialProfile(next);
            setUsername(next.username);
            setAbout(next.about);
        } catch {
            // Ignore malformed sessionStorage value
        }
    }, []);

    const trimmedUsername = username.trim();
    const trimmedAbout = about.trim();

    const usernameChanged = trimmedUsername !== initialProfile.username.trim();
    const aboutChanged = trimmedAbout !== initialProfile.about.trim();
    const hasChanges = usernameChanged || aboutChanged;

    const usernameValid =
        !usernameChanged ||
        (trimmedUsername.length >= 3 && trimmedUsername.length <= 20);
    const aboutValid = trimmedAbout.length <= 250;

    const canSubmit = hasChanges && usernameValid && aboutValid;

    async function submitProfileUpdate() {
        setError("");
        setSuccess("");
        setSubmitting(true);

        // Backend gotcha: only include `username` when it actually changed
        const payload = {};
        if (usernameChanged) payload.username = trimmedUsername;
        if (aboutChanged) payload.about = trimmedAbout;

        try {
            // Later: PATCH /api/users/profile with payload
            // Returns UserUpdateResponse (id, username, email, about, joinedDate)
            await apiFetch("/api/users/profile", {
                method: "PATCH",
                body: payload,
            });

            await refreshUser();

            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser?.id}`],
            });

            const updated = {
                username: trimmedUsername,
                about: trimmedAbout,
            };

            setInitialProfile(updated);

            sessionStorage.setItem(
                "editProfileInitial",
                JSON.stringify(updated),
            );

            setShowConfirm(false);

            setSuccess("Profile updated.");
        } catch (err) {
            setError(
                err?.message || "Could not update profile. Please try again.",
            );
        } finally {
            setSubmitting(false);
        }
    }

    function handleSaveClick(e) {
        e.preventDefault();
        if (!canSubmit || submitting) return;

        setError("");
        setSuccess("");

        // Ask for confirmation if username is changing
        if (usernameChanged) {
            setShowConfirm(true);
            return;
        }

        submitProfileUpdate();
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
                        Update your public username and bio.
                    </p>
                </div>
            </div>

            <form
                onSubmit={handleSaveClick}
                noValidate
                className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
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

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                            {!usernameValid
                                ? "Username must be between 3 and 20 characters"
                                : "Changing your username updates how others mention and find you."}
                        </span>

                        <span>{username.length}/20</span>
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
                            setError("");
                            setSuccess("");
                        }}
                        placeholder="Tell people a little about yourself"
                        className="w-full resize-y rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                    />

                    <div className="flex justify-end text-xs text-muted-foreground">
                        <span>{about.length}/250</span>
                    </div>
                </div>

                {/* Error / success feedback */}
                {error && (
                    <p
                        role="alert"
                        className="text-xs font-medium text-destructive"
                    >
                        {error}
                    </p>
                )}
                {success && (
                    <p className="text-xs font-medium text-emerald-600">
                        {success}
                    </p>
                )}

                {/* Username change confirmation alert */}
                {showConfirm && (
                    <div
                        role="alertdialog"
                        aria-labelledby="confirm-username-title"
                        className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4"
                    >
                        <p
                            id="confirm-username-title"
                            className="text-sm font-medium text-foreground"
                        >
                            Change your username to{" "}
                            <span className="font-semibold">
                                {trimmedUsername}
                            </span>
                            ?
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Your new username will be shown across your profile,
                            posts, and comments.
                        </p>

                        <div className="mt-3 flex items-center justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setShowConfirm(false)}
                                disabled={submitting}
                                className="rounded-full"
                            >
                                Cancel
                            </Button>

                            <Button
                                type="button"
                                size="sm"
                                onClick={submitProfileUpdate}
                                disabled={submitting}
                                className="rounded-full"
                            >
                                {submitting ? "Saving..." : "Okay"}
                            </Button>
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                    <Link
                        href={currentUser ? `/profile/${currentUser.id}` : "/"}
                        className="inline-flex h-9 items-center rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted"
                    >
                        Cancel
                    </Link>

                    <Button
                        type="submit"
                        disabled={!canSubmit || submitting || showConfirm}
                        className="h-9 rounded-full px-6"
                    >
                        {submitting ? "Saving..." : "Save changes"}
                    </Button>
                </div>
            </form>
        </section>
    );
}
