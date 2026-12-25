"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const OTP_LENGTH = 6;
const OTP_DURATION_SECONDS = 5 * 60; // 5 minutes
const RESEND_COOLDOWN_SECONDS = 30;

function formatTimer(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function VerifyEmailPage() {
    const router = useRouter();
    const inputRefs = useRef([]);

    const [email, setEmail] = useState("");
    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
    const [timeLeft, setTimeLeft] = useState(OTP_DURATION_SECONDS);
    const [resendCooldown, setResendCooldown] = useState(
        RESEND_COOLDOWN_SECONDS,
    );
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);

    // Load pending email from sessionStorage on mount; redirect if missing
    useEffect(() => {
        const stored = sessionStorage.getItem("pendingVerifyEmail");
        if (stored) {
            setEmail(stored);
        } else {
            router.replace("/register");
        }
    }, [router]);

    // 5-minute OTP countdown
    useEffect(() => {
        if (timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    // Resend button cooldown
    useEffect(() => {
        if (resendCooldown <= 0) return;

        const timer = setInterval(() => {
            setResendCooldown((prev) => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(timer);
    }, [resendCooldown]);

    const otp = digits.join("");
    const allFilled = digits.every((d) => d.length === 1);
    const canSubmit = allFilled && email.trim().length > 0 && timeLeft > 0;

    function handleDigitChange(index, value) {
        const digit = value.replace(/\D/g, "").slice(-1);
        setDigits((prev) => {
            const next = [...prev];
            next[index] = digit;
            return next;
        });
        setError("");

        if (digit && index < OTP_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handleKeyDown(index, e) {
        if (e.key === "Backspace") {
            if (digits[index]) {
                setDigits((prev) => {
                    const next = [...prev];
                    next[index] = "";
                    return next;
                });
            } else if (index > 0) {
                inputRefs.current[index - 1]?.focus();
            }
        } else if (e.key === "ArrowLeft" && index > 0) {
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handlePaste(e) {
        e.preventDefault();
        const pasted = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, OTP_LENGTH);

        if (!pasted) return;

        const next = Array(OTP_LENGTH).fill("");
        for (let i = 0; i < pasted.length; i++) {
            next[i] = pasted[i];
        }
        setDigits(next);
        setError("");

        const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
        inputRefs.current[focusIndex]?.focus();
    }

    async function handleResend() {
        if (resendCooldown > 0 || resending || !email.trim()) return;

        setError("");
        setResending(true);
        try {
            // Later: call resend OTP endpoint with { email: email.trim() }
            setDigits(Array(OTP_LENGTH).fill(""));
            setTimeLeft(OTP_DURATION_SECONDS);
            setResendCooldown(RESEND_COOLDOWN_SECONDS);
            inputRefs.current[0]?.focus();
        } catch {
            setError("Failed to resend OTP. Please try again.");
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
            // Later: POST /api/auth/register/verify with { email: email.trim(), otp }
            void otp;
            // On HTTP 200:
            sessionStorage.removeItem("pendingVerifyEmail");
            router.push("/login");
        } catch {
            setError("Invalid or expired code. Please try again.");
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
                    <div
                        className="flex items-center justify-center gap-2"
                        onPaste={handlePaste}
                    >
                        {digits.map((digit, index) => (
                            <input
                                key={index}
                                ref={(el) => {
                                    inputRefs.current[index] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                autoComplete={
                                    index === 0 ? "one-time-code" : "off"
                                }
                                maxLength={1}
                                value={digit}
                                onChange={(e) =>
                                    handleDigitChange(index, e.target.value)
                                }
                                onKeyDown={(e) => handleKeyDown(index, e)}
                                aria-label={`Digit ${index + 1}`}
                                className="h-12 w-11 rounded-lg border border-border bg-background text-center text-lg font-semibold text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                            />
                        ))}
                    </div>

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
