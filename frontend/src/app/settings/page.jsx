"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, LogOut, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import OtpInput from "@/src/components/forms/OtpInput";
import ConfirmDialog from "@/src/components/dialogs/ConfirmDialog";
import Spinner from "@/src/components/Spinner";
import { apiFetch } from "@/src/lib/api";
import { useAuth } from "@/src/context/AuthContext";

const OTP_LENGTH = 6;
const OTP_DURATION_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMAIL_STORAGE_KEY = "pendingNewEmail";
const EMAIL_EXPIRY_KEY = "pendingNewEmailOtpExpiresAt";
const EMAIL_RESEND_KEY = "pendingNewEmailResendAt";

function getRemainingSeconds(targetMs, currentMs) {
    if (!targetMs) return 0;
    return Math.max(0, Math.ceil((targetMs - currentMs) / 1000));
}

function formatTimer(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function clearEmailChangeSession() {
    sessionStorage.removeItem(EMAIL_STORAGE_KEY);
    sessionStorage.removeItem(EMAIL_EXPIRY_KEY);
    sessionStorage.removeItem(EMAIL_RESEND_KEY);
}

export default function SettingsPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const {
        currentUser,
        loading: authLoading,
        refreshUser,
        logout,
    } = useAuth();

    // --- Email Change State ---
    const [emailStep, setEmailStep] = useState("request"); // "request" | "verify"
    const [newEmail, setNewEmail] = useState("");
    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
    const [otpExpiresAt, setOtpExpiresAt] = useState(0);
    const [resendAt, setResendAt] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const [emailError, setEmailError] = useState("");
    const [emailSuccess, setEmailSuccess] = useState("");
    const [emailSubmitting, setEmailSubmitting] = useState(false);

    // --- Password Change State ---
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmationNewPassword, setConfirmationNewPassword] = useState("");
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        next: false,
        confirm: false,
    });
    const [passwordError, setPasswordError] = useState("");
    const [passwordSuccess, setPasswordSuccess] = useState("");
    const [passwordSubmitting, setPasswordSubmitting] = useState(false);

    // --- Visibility State ---
    const [optimisticVisibility, setOptimisticVisibility] = useState(null); // { postsVisible?, commentsVisible? } | null
    const [visibilityError, setVisibilityError] = useState("");

    // --- Delete Account State ---
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [deleting, setDeleting] = useState(false);

    // --- Mobile Theme State ---
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        queueMicrotask(() => {
            setIsDark(document.documentElement.classList.contains("dark"));
        });
    }, []);

    function handleToggleTheme() {
        const nextDark = !document.documentElement.classList.contains("dark");
        document.documentElement.classList.toggle("dark", nextDark);
        localStorage.setItem("theme", nextDark ? "dark" : "light");
        setIsDark(nextDark);
    }

    async function handleLogout() {
        await logout();
        router.push("/login");
    }

    // Restore pending email change OTP flow on refresh
    useEffect(() => {
        const storedEmail = sessionStorage.getItem(EMAIL_STORAGE_KEY);
        if (!storedEmail) return;
        const storedExpiry = Number(
            sessionStorage.getItem(EMAIL_EXPIRY_KEY) || 0,
        );
        const storedResend = Number(
            sessionStorage.getItem(EMAIL_RESEND_KEY) || 0,
        );
        queueMicrotask(() => {
            setNewEmail(storedEmail);
            setOtpExpiresAt(storedExpiry);
            setResendAt(storedResend);
            setNow(Date.now());
            setEmailStep("verify");
        });
    }, []);

    // Single interval for OTP + resend timers
    useEffect(() => {
        if (emailStep !== "verify") return;
        const hasActiveTimer =
            otpExpiresAt > Date.now() || resendAt > Date.now();
        if (!hasActiveTimer) return;

        const timer = setInterval(() => {
            const current = Date.now();
            setNow(current);
            if (current >= otpExpiresAt && current >= resendAt) {
                clearInterval(timer);
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [emailStep, otpExpiresAt, resendAt]);

    const timeLeft = getRemainingSeconds(otpExpiresAt, now);
    const resendCooldown = getRemainingSeconds(resendAt, now);

    const trimmedNewEmail = newEmail.trim();
    const canRequestEmailOtp = EMAIL_REGEX.test(trimmedNewEmail);
    const otp = digits.join("");
    const canVerifyEmailOtp =
        digits.every((d) => d.length === 1) && timeLeft > 0;

    const passwordsMatch =
        newPassword.length > 0 && newPassword === confirmationNewPassword;
    const canChangePassword =
        currentPassword.length > 0 && newPassword.length >= 8 && passwordsMatch;

    function startEmailTimers(targetEmail) {
        const current = Date.now();
        const nextExpiry = current + OTP_DURATION_MS;
        const nextResend = current + RESEND_COOLDOWN_MS;

        sessionStorage.setItem(EMAIL_STORAGE_KEY, targetEmail);
        sessionStorage.setItem(EMAIL_EXPIRY_KEY, String(nextExpiry));
        sessionStorage.setItem(EMAIL_RESEND_KEY, String(nextResend));

        setNow(current);
        setOtpExpiresAt(nextExpiry);
        setResendAt(nextResend);
    }

    async function handleRequestEmailChange(e) {
        e.preventDefault();
        if (!canRequestEmailOtp || emailSubmitting) return;

        setEmailError("");
        setEmailSuccess("");
        setEmailSubmitting(true);
        try {
            await apiFetch("/api/users/email/change", {
                method: "POST",
                body: { newEmail: trimmedNewEmail },
            });

            setDigits(Array(OTP_LENGTH).fill(""));
            startEmailTimers(trimmedNewEmail);
            setEmailStep("verify");
        } catch (err) {
            setEmailError(err?.message || "Could not send verification OTP.");
        } finally {
            setEmailSubmitting(false);
        }
    }

    async function handleResendEmailOtp() {
        if (resendCooldown > 0 || emailSubmitting || !trimmedNewEmail) return;

        setEmailError("");
        setEmailSubmitting(true);
        try {
            await apiFetch("/api/users/email/change", {
                method: "POST",
                body: { newEmail: trimmedNewEmail },
            });

            setDigits(Array(OTP_LENGTH).fill(""));
            startEmailTimers(trimmedNewEmail);
        } catch (err) {
            setEmailError(err?.message || "Failed to resend OTP.");
        } finally {
            setEmailSubmitting(false);
        }
    }

    async function handleVerifyEmailChange(e) {
        e.preventDefault();
        if (!canVerifyEmailOtp || emailSubmitting) return;

        setEmailError("");
        setEmailSuccess("");
        setEmailSubmitting(true);
        try {
            await apiFetch("/api/users/email/change/verify", {
                method: "POST",
                body: { email: trimmedNewEmail, otp },
            });

            await refreshUser();
            clearEmailChangeSession();
            setEmailStep("request");
            setNewEmail("");
            setDigits(Array(OTP_LENGTH).fill(""));
            setEmailSuccess("Email successfully changed.");
        } catch (err) {
            setEmailError(err?.message || "Invalid or expired OTP.");
        } finally {
            setEmailSubmitting(false);
        }
    }

    async function handleChangePassword(e) {
        e.preventDefault();
        if (!canChangePassword || passwordSubmitting) return;

        setPasswordError("");
        setPasswordSuccess("");
        setPasswordSubmitting(true);
        try {
            await apiFetch("/api/users/password", {
                method: "PUT",
                body: {
                    currentPassword,
                    newPassword,
                    confirmationNewPassword,
                },
            });

            setCurrentPassword("");
            setNewPassword("");
            setConfirmationNewPassword("");
            setShowPasswords({ current: false, next: false, confirm: false });
            setPasswordSuccess("Password updated successfully.");
        } catch (err) {
            setPasswordError(err?.message || "Could not update password.");
        } finally {
            setPasswordSubmitting(false);
        }
    }

    async function handleDeleteAccount() {
        if (deleting) return;

        setDeleteError("");
        setDeleting(true);
        try {
            await apiFetch("/api/users/profile", { method: "DELETE" });

            queryClient.clear();
            await logout();
            router.replace("/");
        } catch (err) {
            setDeleteError(err?.message || "Could not delete account.");
        } finally {
            setDeleting(false);
        }
    }

    if (authLoading) {
        return <Spinner label="Loading settings..." className="py-16" />;
    }

    if (!currentUser) {
        return (
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-8">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Settings
                </h1>
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    Please log in to view your settings.
                </p>
            </section>
        );
    }

    const postsVisible =
        optimisticVisibility?.postsVisible ??
        Boolean(currentUser?.postsVisible ?? true);
    const commentsVisible =
        optimisticVisibility?.commentsVisible ??
        Boolean(currentUser?.commentsVisible ?? true);

    async function handleToggleVisibility(kind) {
        if (!currentUser) return;

        setVisibilityError("");
        const isPosts = kind === "posts";
        const nextValue = isPosts ? !postsVisible : !commentsVisible;

        setOptimisticVisibility({
            postsVisible: isPosts ? nextValue : postsVisible,
            commentsVisible: isPosts ? commentsVisible : nextValue,
        });

        try {
            await apiFetch(`/api/users/visibility/${kind}`, {
                method: "PATCH",
            });
            await refreshUser();
            queryClient.invalidateQueries({
                queryKey: ["api", `/api/users/${currentUser.id}`],
            });
        } catch (err) {
            setVisibilityError(
                err?.message || "Could not update visibility setting.",
            );
        } finally {
            setOptimisticVisibility(null);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Settings
                </h1>
                <p className="text-sm text-muted-foreground">
                    Manage your privacy, email, password, and account.
                </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">
                    Profile visibility
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                    Control whether other users can see your posts and comments
                    on your profile. Admins can always view them for moderation.
                </p>

                <div className="mt-4 flex flex-col divide-y divide-border">
                    {/* Posts visibility toggle */}
                    <div className="flex items-center justify-between gap-4 py-3">
                        <div>
                            <p className="text-sm font-medium text-foreground">
                                Show posts on profile
                            </p>

                            <p className="text-xs text-muted-foreground">
                                {postsVisible
                                    ? "Anyone visiting your profile can see your posts."
                                    : "Your posts are hidden from other users on your profile."}
                            </p>
                        </div>

                        <button
                            type="button"
                            role="switch"
                            aria-checked={postsVisible}
                            aria-label="Toggle posts visibility"
                            onClick={() => handleToggleVisibility("posts")}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-ring/40 ${
                                postsVisible ? "bg-primary" : "bg-muted"
                            }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-xs transition-transform ${
                                    postsVisible
                                        ? "translate-x-6"
                                        : "translate-x-1"
                                }`}
                            />
                        </button>
                    </div>

                    {/* Comments visibility toggle */}
                    <div className="flex items-center justify-between gap-4 py-3">
                        <div>
                            <p className="text-sm font-medium text-foreground">
                                Show comments on profile
                            </p>

                            <p className="text-xs text-muted-foreground">
                                {commentsVisible
                                    ? "Anyone visiting your profile can see your comments."
                                    : "Your comments are hidden from other users on your profile."}
                            </p>
                        </div>

                        <button
                            type="button"
                            role="switch"
                            aria-checked={commentsVisible}
                            aria-label="Toggle comments visibility"
                            onClick={() => handleToggleVisibility("comments")}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-ring/40 ${
                                commentsVisible ? "bg-primary" : "bg-muted"
                            }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-xs transition-transform ${
                                    commentsVisible
                                        ? "translate-x-6"
                                        : "translate-x-1"
                                }`}
                            />
                        </button>
                    </div>
                </div>

                {visibilityError && (
                    <p
                        role="alert"
                        className="mt-2 text-xs font-medium text-destructive"
                    >
                        {visibilityError}
                    </p>
                )}
            </div>

            {/* 1. Change Email */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">
                    Change email
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    We&apos;ll send a 6-digit verification code to your new
                    email address.
                </p>

                {emailStep === "request" ? (
                    <form
                        onSubmit={handleRequestEmailChange}
                        noValidate
                        className="mt-4 flex flex-col gap-3"
                    >
                        <input
                            type="email"
                            value={newEmail}
                            onChange={(e) => {
                                setNewEmail(e.target.value);
                                setEmailError("");
                                setEmailSuccess("");
                            }}
                            placeholder="new@example.com"
                            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                        />

                        {emailError && (
                            <p
                                role="alert"
                                className="text-xs font-medium text-destructive"
                            >
                                {emailError}
                            </p>
                        )}
                        {emailSuccess && (
                            <p className="text-xs font-medium text-emerald-600">
                                {emailSuccess}
                            </p>
                        )}

                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={
                                    !canRequestEmailOtp || emailSubmitting
                                }
                                className="rounded-full px-5"
                            >
                                {emailSubmitting ? "Sending..." : "Send OTP"}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form
                        onSubmit={handleVerifyEmailChange}
                        noValidate
                        className="mt-4 flex flex-col gap-4"
                    >
                        <p className="text-sm text-muted-foreground">
                            Code sent to{" "}
                            <span className="font-medium text-foreground">
                                {trimmedNewEmail}
                            </span>
                        </p>

                        <p
                            className={`text-center font-mono text-base font-semibold ${
                                timeLeft === 0
                                    ? "text-destructive"
                                    : "text-foreground"
                            }`}
                        >
                            {timeLeft > 0
                                ? formatTimer(timeLeft)
                                : "Code expired"}
                        </p>

                        <OtpInput
                            digits={digits}
                            onChangeDigits={setDigits}
                            onErrorClear={() => setEmailError("")}
                        />

                        {emailError && (
                            <p
                                role="alert"
                                className="text-center text-xs font-medium text-destructive"
                            >
                                {emailError}
                            </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    clearEmailChangeSession();
                                    setEmailStep("request");
                                    setEmailError("");
                                }}
                            >
                                Cancel
                            </Button>

                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleResendEmailOtp}
                                    disabled={
                                        resendCooldown > 0 || emailSubmitting
                                    }
                                    className="rounded-full"
                                >
                                    {resendCooldown > 0
                                        ? `Resend (${resendCooldown}s)`
                                        : "Resend OTP"}
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={
                                        !canVerifyEmailOtp || emailSubmitting
                                    }
                                    className="rounded-full px-5"
                                >
                                    {emailSubmitting
                                        ? "Verifying..."
                                        : "Verify & save"}
                                </Button>
                            </div>
                        </div>
                    </form>
                )}
            </div>

            {/* 2. Change Password */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">
                    Change password
                </h2>

                <form
                    onSubmit={handleChangePassword}
                    noValidate
                    className="mt-4 flex flex-col gap-3"
                >
                    {[
                        {
                            key: "current",
                            label: "Current password",
                            value: currentPassword,
                            setter: setCurrentPassword,
                        },
                        {
                            key: "next",
                            label: "New password",
                            value: newPassword,
                            setter: setNewPassword,
                        },
                        {
                            key: "confirm",
                            label: "Confirm new password",
                            value: confirmationNewPassword,
                            setter: setConfirmationNewPassword,
                        },
                    ].map((field) => (
                        <div key={field.key} className="flex flex-col gap-1.5">
                            <label className="text-sm font-medium text-foreground">
                                {field.label}
                            </label>
                            <div className="relative flex items-center">
                                <input
                                    type={
                                        showPasswords[field.key]
                                            ? "text"
                                            : "password"
                                    }
                                    value={field.value}
                                    onChange={(e) => {
                                        field.setter(e.target.value);
                                        setPasswordError("");
                                        setPasswordSuccess("");
                                    }}
                                    className="h-10 w-full rounded-lg border border-border bg-background pl-3 pr-10 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={() =>
                                        setShowPasswords((prev) => ({
                                            ...prev,
                                            [field.key]: !prev[field.key],
                                        }))
                                    }
                                    aria-label={
                                        showPasswords[field.key]
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    className="absolute right-2"
                                >
                                    {showPasswords[field.key] ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                        </div>
                    ))}

                    {confirmationNewPassword.length > 0 && !passwordsMatch && (
                        <p className="text-xs text-destructive">
                            Passwords do not match
                        </p>
                    )}
                    {passwordError && (
                        <p
                            role="alert"
                            className="text-xs font-medium text-destructive"
                        >
                            {passwordError}
                        </p>
                    )}
                    {passwordSuccess && (
                        <p className="text-xs font-medium text-emerald-600">
                            {passwordSuccess}
                        </p>
                    )}

                    <div className="flex justify-end pt-1">
                        <Button
                            type="submit"
                            disabled={!canChangePassword || passwordSubmitting}
                            className="rounded-full px-5"
                        >
                            {passwordSubmitting
                                ? "Updating..."
                                : "Update password"}
                        </Button>
                    </div>
                </form>
            </div>

            {/* 3. Delete Account */}
            <div className="rounded-2xl border border-destructive/30 bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-destructive">
                    Delete account
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    This soft-deletes your account and logs you out of all
                    active sessions.
                </p>

                {deleteError && (
                    <p
                        role="alert"
                        className="mt-3 text-xs font-medium text-destructive"
                    >
                        {deleteError}
                    </p>
                )}

                <div className="mt-4 flex justify-end">
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setConfirmDelete(true)}
                        className="rounded-full px-5"
                    >
                        Delete account
                    </Button>
                </div>

                <ConfirmDialog
                    open={confirmDelete}
                    title="Delete your account?"
                    description="This will soft-delete your account and immediately log you out of all active sessions."
                    confirmLabel={deleting ? "Deleting..." : "Confirm delete"}
                    cancelLabel="Cancel"
                    destructive={true}
                    loading={deleting}
                    onConfirm={handleDeleteAccount}
                    onCancel={() => setConfirmDelete(false)}
                />
            </div>

            {/* Mobile-only Theme & Logout */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm md:hidden">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        {isDark ? (
                            <Moon className="h-4 w-4 text-muted-foreground" />
                        ) : (
                            <Sun className="h-4 w-4 text-muted-foreground" />
                        )}
                        <div className="flex flex-col leading-tight">
                            <span className="text-sm font-medium text-foreground">
                                Theme
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {isDark ? "Dark" : "Light"}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        role="switch"
                        aria-checked={isDark}
                        aria-label="Toggle dark mode"
                        onClick={handleToggleTheme}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                            isDark ? "bg-primary" : "bg-input"
                        }`}
                    >
                        <span
                            className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-sm transition-transform ${
                                isDark ? "translate-x-4" : "translate-x-0.5"
                            }`}
                        />
                    </button>
                </div>

                <div className="border-t border-border pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleLogout}
                        className="w-full rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Log out</span>
                    </Button>
                </div>
            </div>
        </section>
    );
}
