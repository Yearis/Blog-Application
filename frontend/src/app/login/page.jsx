"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/src/lib/api";
import { useAuth } from "@/src/context/AuthContext";

export default function LoginPage() {
    const [usernameOrEmail, setUsernameOrEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const router = useRouter();
    const { refreshUser } = useAuth();

    const canSubmit = usernameOrEmail.trim().length > 0 && password.length > 0;

    async function handleSubmit(e) {
        e.preventDefault();
        if (!canSubmit || submitting) return;

        setError("");
        setSubmitting(true);
        try {
            await apiFetch("/api/auth/login", {
                method: "POST",
                body: {
                    usernameOrEmail: usernameOrEmail.trim(),
                    password,
                },
            });

            // once logged in refresh user/load user
            await refreshUser();

            // Reset form state so revisiting /login (Next.js router cache) starts clean
            setUsernameOrEmail("");
            setPassword("");
            setShowPassword(false);
            setError("");

            // redirect to home page once the user is loaded
            router.replace("/");
        } catch (err) {
            setError(err?.message || "Invalid credentials. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-6">
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        Welcome back
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Log in to your NeXus account.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                >
                    {/* Username or Email */}
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="usernameOrEmail"
                            className="text-sm font-medium text-foreground"
                        >
                            Username or email
                        </label>

                        <input
                            id="usernameOrEmail"
                            name="usernameOrEmail"
                            type="text"
                            autoComplete="username"
                            value={usernameOrEmail}
                            onChange={(e) => {
                                setUsernameOrEmail(e.target.value);
                                setError("");
                            }}
                            placeholder="your_username or you@example.com"
                            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                        />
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
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setError("");
                                }}
                                placeholder="Enter your password"
                                className="h-10 w-full rounded-lg border border-border bg-background pl-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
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
                        {submitting ? "Logging in..." : "Log in"}
                    </Button>
                </form>

                <div className="mt-5 flex items-center justify-between text-sm">
                    <Link
                        href="/forgot-password"
                        className="text-muted-foreground hover:text-foreground hover:underline"
                    >
                        Forgot password?
                    </Link>

                    <Link
                        href="/register"
                        className="font-medium text-foreground hover:underline"
                    >
                        Register
                    </Link>
                </div>
            </div>
        </section>
    );
}
