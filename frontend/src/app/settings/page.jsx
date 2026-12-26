"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import OtpInput from "@/src/components/forms/OtpInput";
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
    const { currentUser, loading: authLoading, refreshUser, logout } = useAuth();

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

    // --- Delete Account State ---
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [deleting, setDeleting] = useState(false);

    // Restore pending email change OTP flow on refresh
    useEffect(() => {
        const storedEmail = sessionStorage.getItem(EMAIL_STORAGE_KEY);
        if (storedEmail) {
            setNewEmail(storedEmail);
            setOtpExpiresAt(
                Number(sessionStorage.getItem(EMAIL_EXPIRY_KEY) || 0),
            );
            setResendAt(Number(sessionStorage.getItem(EMAIL_RESEND_KEY) || 0));
            setNow(Date.now());
            setEmailStep("verify");
        }
    }, []);

    // Single interval for OTP + resend timers
    useEffect(() => {
        if (emailStep !== "verify") return;
        const hasActiveTimer = otpExpiresAt > Date.now() || resendAt > Date.now();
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
        currentPassword.length > 0 &&
        newPassword.length >= 8 &&
        passwordsMatch;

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
        return (
            <p className="py-16 text-center text-sm text-muted-foreground">
                Loading settings...
            </p>
        );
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

    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Settings
                </h1>
                <p className="text-sm text-muted-foreground">
                    Manage your email, password, and account.
                </p>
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
                                disabled={!canRequestEmailOtp || emailSubmitting}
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

                {!confirmDelete ? (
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
                ) : (
                    <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4">
                        <p className="text-sm font-medium text-foreground">
                            Are you sure you want to delete your account?
                        </p>
                        <div className="mt-3 flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmDelete(false)}
                                disabled={deleting}
                                className="rounded-full"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={handleDeleteAccount}
                                disabled={deleting}
                                className="rounded-full"
                            >
                                {deleting ? "Deleting..." : "Confirm delete"}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
