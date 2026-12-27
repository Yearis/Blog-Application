"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import OtpInput from "@/src/components/forms/OtpInput";
import { apiFetch } from "@/src/lib/api";

const OTP_LENGTH = 6;
const OTP_DURATION_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STORAGE_EMAIL_KEY = "pendingResetEmail";
const STORAGE_OTP_EXPIRY_KEY = "pendingResetOtpExpiresAt";
const STORAGE_RESEND_AT_KEY = "pendingResetResendAt";

function getRemainingSeconds(timestampMs, currentMs) {
    if (!timestampMs) return 0;
    return Math.max(0, Math.ceil((timestampMs - currentMs) / 1000));
}

function formatTimer(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function saveResetSession(email, otpExpiresAt, resendAt) {
    sessionStorage.setItem(STORAGE_EMAIL_KEY, email);
    sessionStorage.setItem(STORAGE_OTP_EXPIRY_KEY, String(otpExpiresAt));
    sessionStorage.setItem(STORAGE_RESEND_AT_KEY, String(resendAt));
}

function clearResetSession() {
    sessionStorage.removeItem(STORAGE_EMAIL_KEY);
    sessionStorage.removeItem(STORAGE_OTP_EXPIRY_KEY);
    sessionStorage.removeItem(STORAGE_RESEND_AT_KEY);
}

export default function ForgotPasswordPage() {
    const router = useRouter();

    const [hydrated, setHydrated] = useState(false);
    const [step, setStep] = useState("request"); // "request" | "reset"
    const [email, setEmail] = useState("");
    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
    const [newPassword, setNewPassword] = useState("");
    const [confirmationNewPassword, setConfirmationNewPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [otpExpiresAt, setOtpExpiresAt] = useState(0);
    const [resendAt, setResendAt] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);

    // Restore reset email + accurate expiry timestamps on refresh
    useEffect(() => {
        const storedEmail = sessionStorage.getItem(STORAGE_EMAIL_KEY);
        const storedExpiry = Number(
            sessionStorage.getItem(STORAGE_OTP_EXPIRY_KEY) || 0,
        );
        const storedResend = Number(
            sessionStorage.getItem(STORAGE_RESEND_AT_KEY) || 0,
        );

        queueMicrotask(() => {
            if (storedEmail) {
                setEmail(storedEmail);
                setOtpExpiresAt(storedExpiry);
                setResendAt(storedResend);
                setNow(Date.now());
                setStep("reset");
            }
            setHydrated(true);
        });
    }, []);

    // Single interval that updates `now` while either timer is active
    useEffect(() => {
        if (step !== "reset") return;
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
    }, [step, otpExpiresAt, resendAt]);

    const timeLeft = getRemainingSeconds(otpExpiresAt, now);
    const resendCooldown = getRemainingSeconds(resendAt, now);

    const trimmedEmail = email.trim();
    const canRequest = EMAIL_REGEX.test(trimmedEmail);

    const otp = digits.join("");
    const allFilled = digits.every((d) => d.length === 1);
    const passwordsMatch =
        newPassword.length > 0 && newPassword === confirmationNewPassword;
    const canReset =
        allFilled &&
        newPassword.length >= 8 &&
        passwordsMatch &&
        timeLeft > 0;

    function startTimers(targetEmail) {
        const current = Date.now();
        const nextExpiry = current + OTP_DURATION_MS;
        const nextResend = current + RESEND_COOLDOWN_MS;

        setNow(current);
        setOtpExpiresAt(nextExpiry);
        setResendAt(nextResend);
        saveResetSession(targetEmail, nextExpiry, nextResend);
    }

    async function handleRequestOtp(e) {
        e.preventDefault();
        if (!canRequest || submitting) return;

        setError("");
        setSubmitting(true);
        try {
            await apiFetch("/api/auth/forgot-password/request", {
                method: "POST",
                body: { email: trimmedEmail },
            });

            setDigits(Array(OTP_LENGTH).fill(""));
            startTimers(trimmedEmail);
            setStep("reset");
        } catch (err) {
            setError(
                err?.message || "Could not send reset code. Please try again.",
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function handleResend() {
        if (resendCooldown > 0 || resending || !trimmedEmail) return;

        setError("");
        setResending(true);
        try {
            await apiFetch("/api/auth/forgot-password/request", {
                method: "POST",
                body: { email: trimmedEmail },
            });

            setDigits(Array(OTP_LENGTH).fill(""));
            startTimers(trimmedEmail);
        } catch (err) {
            setError(err?.message || "Failed to resend OTP. Please try again.");
        } finally {
            setResending(false);
        }
    }

    async function handleResetPassword(e) {
        e.preventDefault();
        if (!canReset || submitting) return;

        setError("");
        setSubmitting(true);
        try {
            await apiFetch("/api/auth/forgot-password/reset", {
                method: "POST",
                body: {
                    email: trimmedEmail,
                    otp,
                    newPassword,
                    confirmationNewPassword,
                },
            });

            clearResetSession();
            setStep("request");
            setEmail("");
            setDigits(Array(OTP_LENGTH).fill(""));
            setNewPassword("");
            setConfirmationNewPassword("");
            setShowNewPassword(false);
            setShowConfirmPassword(false);
            setOtpExpiresAt(0);
            setResendAt(0);
            setError("");
            router.push("/login");
        } catch (err) {
            // Backend consumes OTP on step 2 if user reuses old password,
            // so show the server message along with a Resend OTP hint.
            setError(
                err?.message
                    ? `${err.message} (You may need to click Resend OTP to get a new code.)`
                    : "Reset failed. If you reused your old password, click Resend OTP to get a new code.",
            );
        } finally {
            setSubmitting(false);
        }
    }

    function handleBackToEmail() {
        clearResetSession();
        setOtpExpiresAt(0);
        setResendAt(0);
        setStep("request");
        setError("");
    }

    // Avoid flashing step 1 before checking sessionStorage
    if (!hydrated) {
        return null;
    }

    return (
        <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                {step === "request" ? (
                    <>
                        <div className="mb-6">
                            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                                Forgot password
                            </h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Enter your email and we&apos;ll send a 6-digit
                                reset code.
                            </p>
                        </div>

                        <form
                            onSubmit={handleRequestOtp}
                            noValidate
                            className="flex flex-col gap-4"
                        >
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="reset-email"
                                    className="text-sm font-medium text-foreground"
                                >
                                    Email
                                </label>
                                <input
                                    id="reset-email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="you@example.com"
                                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                                />
                            </div>

                            <p
                                role="alert"
                                className="min-h-4 text-xs font-medium text-destructive"
                            >
                                {error}
                            </p>

                            <Button
                                type="submit"
                                disabled={!canRequest || submitting}
                                className="h-10 w-full rounded-full"
                            >
                                {submitting ? "Sending..." : "Send OTP"}
                            </Button>
                        </form>

                        <p className="mt-5 text-center text-sm text-muted-foreground">
                            Remembered your password?{" "}
                            <Link
                                href="/login"
                                className="font-medium text-foreground hover:underline"
                            >
                                Log in
                            </Link>
                        </p>
                    </>
                ) : (
                    <>
                        <div className="mb-4">
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={handleBackToEmail}
                                className="-ml-2 mb-2 text-muted-foreground"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Change email
                            </Button>
                            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                                Reset password
                            </h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Enter the 6-digit code sent to{" "}
                                <span className="font-medium text-foreground">
                                    {trimmedEmail}
                                </span>
                            </p>
                        </div>

                        <p
                            className={`mb-4 text-center font-mono text-lg font-semibold ${
                                timeLeft === 0
                                    ? "text-destructive"
                                    : "text-foreground"
                            }`}
                        >
                            {timeLeft > 0
                                ? formatTimer(timeLeft)
                                : "Code expired"}
                        </p>

                        <form
                            onSubmit={handleResetPassword}
                            noValidate
                            className="flex flex-col gap-4"
                        >
                            <OtpInput
                                digits={digits}
                                onChangeDigits={setDigits}
                                onErrorClear={() => setError("")}
                            />

                            {/* New Password */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="new-password"
                                    className="text-sm font-medium text-foreground"
                                >
                                    New password
                                </label>
                                <div className="relative flex items-center">
                                    <input
                                        id="new-password"
                                        type={
                                            showNewPassword
                                                ? "text"
                                                : "password"
                                        }
                                        autoComplete="new-password"
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            setError("");
                                        }}
                                        placeholder="At least 8 characters"
                                        className="h-10 w-full rounded-lg border border-border bg-background pl-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() =>
                                            setShowNewPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showNewPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        className="absolute right-2"
                                    >
                                        {showNewPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {/* Confirm New Password */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="confirm-new-password"
                                    className="text-sm font-medium text-foreground"
                                >
                                    Confirm new password
                                </label>
                                <div className="relative flex items-center">
                                    <input
                                        id="confirm-new-password"
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        autoComplete="new-password"
                                        value={confirmationNewPassword}
                                        onChange={(e) => {
                                            setConfirmationNewPassword(
                                                e.target.value,
                                            );
                                            setError("");
                                        }}
                                        placeholder="Re-enter new password"
                                        className="h-10 w-full rounded-lg border border-border bg-background pl-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                (prev) => !prev,
                                            )
                                        }
                                        aria-label={
                                            showConfirmPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        className="absolute right-2"
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                                {confirmationNewPassword.length > 0 &&
                                    !passwordsMatch && (
                                        <p className="text-xs text-destructive">
                                            Passwords do not match
                                        </p>
                                    )}
                            </div>

                            <p
                                role="alert"
                                className="min-h-4 text-center text-xs font-medium text-destructive"
                            >
                                {error}
                            </p>

                            <div className="flex flex-col gap-2.5 sm:flex-row">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleResend}
                                    disabled={resendCooldown > 0 || resending}
                                    className="h-10 flex-1 rounded-full"
                                >
                                    {resendCooldown > 0
                                        ? `Resend OTP (${resendCooldown}s)`
                                        : resending
                                          ? "Sending..."
                                          : "Resend OTP"}
                                </Button>

                                <Button
                                    type="submit"
                                    disabled={!canReset || submitting}
                                    className="h-10 flex-1 rounded-full"
                                >
                                    {submitting
                                        ? "Resetting..."
                                        : "Reset password"}
                                </Button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </section>
    );
}
