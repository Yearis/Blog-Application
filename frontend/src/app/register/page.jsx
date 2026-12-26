"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/src/lib/api";

const PASSWORD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}.*$/;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
    const router = useRouter();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [touched, setTouched] = useState({
        username: false,
        email: false,
        password: false,
    });
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    const usernameError =
        touched.username &&
        (trimmedUsername.length < 3 || trimmedUsername.length > 20)
            ? "Username must be between 3 and 20 characters"
            : "";

    const emailError =
        touched.email && !EMAIL_REGEX.test(trimmedEmail)
            ? "Enter a valid email address"
            : "";

    const passwordError =
        touched.password && !PASSWORD_REGEX.test(password)
            ? "8+ chars with uppercase, lowercase, and a special character"
            : "";

    const canSubmit =
        trimmedUsername.length >= 3 &&
        trimmedUsername.length <= 20 &&
        EMAIL_REGEX.test(trimmedEmail) &&
        PASSWORD_REGEX.test(password);

    async function handleSubmit(e) {
        e.preventDefault();
        setTouched({ username: true, email: true, password: true });
        if (!canSubmit || submitting) return;

        setError("");
        setSubmitting(true);

        const payload = {
            username: trimmedUsername,
            email: trimmedEmail,
            password,
            about: `Hii, I'm ${trimmedUsername} nice to meet you`,
        };

        try {
            // Later: POST /api/auth/register with payload

            await apiFetch("/api/auth/register", {
                method: "POST",
                body: payload,
            });

            // void payload;

            sessionStorage.setItem("pendingVerifyEmail", trimmedEmail);

            // Reset form state so revisiting /register starts clean
            setUsername("");
            setEmail("");
            setPassword("");
            setShowPassword(false);
            setTouched({ username: false, email: false, password: false });
            setError("");

            router.push("/verify");
        } catch (err) {
            setError(err?.message || "Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-6">
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Create an account
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Join X to write posts, comment, and follow creators.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                >
                    {/* Username */}
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="username"
                            className="text-sm font-medium text-foreground"
                        >
                            Username
                        </label>

                        <input
                            id="username"
                            name="username"
                            type="text"
                            autoComplete="username"
                            minLength={3}
                            maxLength={20}
                            value={username}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                setError("");
                            }}
                            onBlur={() =>
                                setTouched((prev) => ({
                                    ...prev,
                                    username: true,
                                }))
                            }
                            placeholder="your_username"
                            aria-invalid={Boolean(usernameError)}
                            className={`h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 ${
                                usernameError
                                    ? "border-destructive focus:ring-destructive/20"
                                    : "border-border focus:border-ring focus:ring-ring/30"
                            }`}
                        />

                        {usernameError && (
                            <p
                                role="alert"
                                className="text-xs text-destructive"
                            >
                                {usernameError}
                            </p>
                        )}
                    </div>

                    {/* Email */}
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="email"
                            className="text-sm font-medium text-foreground"
                        >
                            Email
                        </label>

                        <input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setError("");
                            }}
                            onBlur={() =>
                                setTouched((prev) => ({ ...prev, email: true }))
                            }
                            placeholder="you@example.com"
                            aria-invalid={Boolean(emailError)}
                            className={`h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 ${
                                emailError
                                    ? "border-destructive focus:ring-destructive/20"
                                    : "border-border focus:border-ring focus:ring-ring/30"
                            }`}
                        />

                        {emailError && (
                            <p
                                role="alert"
                                className="text-xs text-destructive"
                            >
                                {emailError}
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="password"
                            className="text-sm font-medium text-foreground"
                        >
                            Password
                        </label>

                        <div className="relative flex items-center">
                            <input
                                id="password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setError("");
                                }}
                                onBlur={() =>
                                    setTouched((prev) => ({
                                        ...prev,
                                        password: true,
                                    }))
                                }
                                placeholder="Create a strong password"
                                aria-invalid={Boolean(passwordError)}
                                className={`h-10 w-full rounded-lg border bg-background pl-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 ${
                                    passwordError
                                        ? "border-destructive focus:ring-destructive/20"
                                        : "border-border focus:border-ring focus:ring-ring/30"
                                }`}
                            />

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                className="absolute right-2"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </Button>
                        </div>

                        {passwordError && (
                            <p
                                role="alert"
                                className="text-xs text-destructive"
                            >
                                {passwordError}
                            </p>
                        )}
                    </div>

                    {/* Dedicated error slot above button */}
                    <p
                        role="alert"
                        className="min-h-4 text-xs font-medium text-destructive"
                    >
                        {error}
                    </p>

                    <Button
                        type="submit"
                        disabled={!canSubmit || submitting}
                        className="h-10 w-full rounded-full"
                    >
                        {submitting ? "Creating account..." : "Register"}
                    </Button>
                </form>

                <p className="mt-5 text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <Link
                        href="/login"
                        className="font-medium text-foreground hover:underline"
                    >
                        Log in
                    </Link>
                </p>
            </div>
        </section>
    );
}
