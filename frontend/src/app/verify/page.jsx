"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import OtpInput from "@/src/components/forms/OtpInput";
import { apiFetch } from "@/src/lib/api";

const OTP_LENGTH = 6;
const OTP_DURATION_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;

const STORAGE_EMAIL_KEY = "pendingVerifyEmail";
const STORAGE_OTP_EXPIRY_KEY = "pendingVerifyOtpExpiresAt";
const STORAGE_RESEND_AT_KEY = "pendingVerifyResendAt";

function getRemainingSeconds(targetMs, currentMs) {
    if (!targetMs) return 0;
    return Math.max(0, Math.ceil((targetMs - currentMs) / 1000));
}

function formatTimer(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function clearVerifySession() {
    sessionStorage.removeItem(STORAGE_EMAIL_KEY);
    sessionStorage.removeItem(STORAGE_OTP_EXPIRY_KEY);
    sessionStorage.removeItem(STORAGE_RESEND_AT_KEY);
}

export default function VerifyEmailPage() {
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
    const [otpExpiresAt, setOtpExpiresAt] = useState(0);
    const [resendAt, setResendAt] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);

    // Load pending email + expiry timestamps; redirect immediately if missing
    useEffect(() => {
        const storedEmail = sessionStorage.getItem(STORAGE_EMAIL_KEY);
        if (!storedEmail) {
            router.replace("/register");
            return;
        }

        const current = Date.now();
        let storedExpiry = Number(
            sessionStorage.getItem(STORAGE_OTP_EXPIRY_KEY) || 0,
        );
        let storedResend = Number(
            sessionStorage.getItem(STORAGE_RESEND_AT_KEY) || 0,
        );

        // Initialize timestamps if navigating fresh from /register
        if (!storedExpiry) {
            storedExpiry = current + OTP_DURATION_MS;
            sessionStorage.setItem(
                STORAGE_OTP_EXPIRY_KEY,
                String(storedExpiry),
            );
        }
        if (!storedResend) {
            storedResend = current + RESEND_COOLDOWN_MS;
            sessionStorage.setItem(STORAGE_RESEND_AT_KEY, String(storedResend));
        }

        queueMicrotask(() => {
            setEmail(storedEmail);
            setOtpExpiresAt(storedExpiry);
            setResendAt(storedResend);
            setNow(current);
        });
    }, [router]);

    // Single interval updating `now` while either timer is active
    useEffect(() => {
        if (!email) return;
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
    }, [email, otpExpiresAt, resendAt]);

    const timeLeft = getRemainingSeconds(otpExpiresAt, now);
    const resendCooldown = getRemainingSeconds(resendAt, now);

    const otp = digits.join("");
    const allFilled = digits.every((d) => d.length === 1);
    const canSubmit = allFilled && email.trim().length > 0 && timeLeft > 0;

    async function handleResend() {
        if (resendCooldown > 0 || resending || !email.trim()) return;

        setError("");
        setResending(true);
        try {
            await apiFetch("/api/auth/register/resend-otp", {
                method: "POST",
                body: { email: email.trim() },
            });

            const current = Date.now();
            const nextExpiry = current + OTP_DURATION_MS;
            const nextResend = current + RESEND_COOLDOWN_MS;

            sessionStorage.setItem(STORAGE_OTP_EXPIRY_KEY, String(nextExpiry));
            sessionStorage.setItem(STORAGE_RESEND_AT_KEY, String(nextResend));

            setDigits(Array(OTP_LENGTH).fill(""));
            setNow(current);
            setOtpExpiresAt(nextExpiry);
            setResendAt(nextResend);
        } catch (err) {
            setError(err?.message || "Failed to resend OTP. Please try again.");
        } finally {
            setResending(false);
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!canSubmit || submitting) return;

        setError("");
        setSubmitting(true);
        try {
            await apiFetch("/api/auth/register/verify", {
                method: "POST",
                body: { email: email.trim(), otp },
            });

            clearVerifySession();
            setEmail("");
            setDigits(Array(OTP_LENGTH).fill(""));
            setOtpExpiresAt(0);
            setResendAt(0);
            setError("");

            router.push("/login");
        } catch (err) {
            setError(
                err?.message || "Invalid or expired code. Please try again.",
            );
        } finally {
            setSubmitting(false);
        }
    }

    // Prevent flashing the verify form before checking sessionStorage / redirecting
    if (!email) {
        return null;
    }

    return (
        <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-5 text-center">
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Verify email
                    </h1>

                    <p className="mt-1.5 text-sm text-muted-foreground">
                        Enter the 6-digit code sent to{" "}
                        <span className="font-medium text-foreground">
                            {email}
                        </span>
                    </p>
                </div>

                {/* 5-minute countdown */}
                <p
                    className={`mb-5 text-center font-mono text-lg font-semibold ${
                        timeLeft === 0 ? "text-destructive" : "text-foreground"
                    }`}
                >
                    {timeLeft > 0 ? formatTimer(timeLeft) : "Code expired"}
                </p>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                >
                    {/* 6 OTP boxes */}
                    <OtpInput
                        digits={digits}
                        onChangeDigits={setDigits}
                        onErrorClear={() => setError("")}
                    />

                    {/* Dedicated error slot above buttons */}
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
                            disabled={
                                resendCooldown > 0 || resending || !email.trim()
                            }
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
                            disabled={!canSubmit || submitting}
                            className="h-10 flex-1 rounded-full"
                        >
                            {submitting ? "Verifying..." : "Submit"}
                        </Button>
                    </div>
                </form>
            </div>
        </section>
    );
}
