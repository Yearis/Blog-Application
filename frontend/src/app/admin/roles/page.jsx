"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Search, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { apiFetch } from "@/src/lib/api";

export default function AdminRolesPage() {
    const { currentUser } = useAuth();
    const isSuperAdmin = Boolean(
        currentUser?.roles?.some(
            (r) => String(r).toUpperCase() === "ROLE_SUPER_ADMIN",
        ),
    );

    const roleOptions = isSuperAdmin
        ? [
              { value: "ROLE_USER", label: "User" },
              { value: "ROLE_ADMIN", label: "Admin" },
              { value: "ROLE_SUPER_ADMIN", label: "Super Admin" },
          ]
        : [
              { value: "ROLE_USER", label: "User" },
              { value: "ROLE_ADMIN", label: "Admin" },
          ];

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [searched, setSearched] = useState(false);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState("");
    const [selectedRoles, setSelectedRoles] = useState({});
    const [updatingId, setUpdatingId] = useState(null);
    const [feedback, setFeedback] = useState({});
    const requestIdRef = useRef(0);

    const runSearch = useCallback(async (trimmed) => {
        const requestId = ++requestIdRef.current;
        setError("");
        setSearching(true);
        setSearched(true);
        try {
            const data = await apiFetch(
                `/api/users/search?username=${encodeURIComponent(trimmed)}`,
            );
            if (requestId !== requestIdRef.current) return;
            setResults(Array.isArray(data) ? data : []);
        } catch (err) {
            if (requestId !== requestIdRef.current) return;
            setError(err.message || "Failed to search users.");
            setResults([]);
        } finally {
            if (requestId === requestIdRef.current) {
                setSearching(false);
            }
        }
    }, []);

    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            requestIdRef.current += 1;
            setResults([]);
            setSearched(false);
            setSearching(false);
            setError("");
            setFeedback({});
            return;
        }

        const timer = setTimeout(() => {
            runSearch(trimmed);
        }, 450);

        return () => clearTimeout(timer);
    }, [query, runSearch]);

    async function handleSearch(e) {
        e.preventDefault();
        const trimmed = query.trim();
        if (!trimmed) return;
        runSearch(trimmed);
    }

    async function handleUpdateRole(userId) {
        const roleName = selectedRoles[userId] || "ROLE_USER";
        setUpdatingId(userId);
        setFeedback((prev) => ({ ...prev, [userId]: null }));
        try {
            const message = await apiFetch("/api/admin/users/role", {
                method: "PUT",
                body: { userId, roleName },
            });
            setFeedback((prev) => ({
                ...prev,
                [userId]: {
                    type: "success",
                    text:
                        typeof message === "string" && message.trim()
                            ? message
                            : `Role updated to ${roleName}.`,
                },
            }));
        } catch (err) {
            setFeedback((prev) => ({
                ...prev,
                [userId]: {
                    type: "error",
                    text: err.message || "Failed to update role.",
                },
            }));
        } finally {
            setUpdatingId(null);
        }
    }

    return (
        <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            <div className="flex items-center gap-2.5">
                <UserCog className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        User roles
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Search for a user by username and update their role.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search username..."
                        className="h-10 w-full rounded-full border border-border bg-background pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                </div>
                <Button
                    type="submit"
                    disabled={searching || !query.trim()}
                    className="h-10 rounded-full px-5"
                >
                    {searching && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Search</span>
                </Button>
            </form>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                    {error}
                </p>
            )}

            {searching && (
                <Spinner label="Searching users..." className="py-8" />
            )}

            {!searching && searched && results.length === 0 && !error && (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No users found matching &ldquo;{query.trim()}&rdquo;.
                </div>
            )}

            {!searching && results.length > 0 && (
                <div className="flex flex-col gap-3">
                    {results.map((user) => {
                        const rowFeedback = feedback[user.id];
                        const isUpdating = updatingId === user.id;

                        return (
                            <div
                                key={user.id}
                                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Link
                                            href={`/profile/${user.id}`}
                                            className="font-semibold text-foreground hover:underline"
                                        >
                                            {user.username}
                                        </Link>
                                        <span className="text-xs text-muted-foreground">
                                            #{user.id}
                                        </span>
                                        {user.isBanned && (
                                            <span className="rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-xs text-destructive">
                                                Banned
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                        {user.about || "No bio"} ·{" "}
                                        {user.followersCount ?? 0} followers
                                    </p>
                                    {rowFeedback && (
                                        <p
                                            className={`mt-1.5 text-xs font-medium ${
                                                rowFeedback.type === "error"
                                                    ? "text-destructive"
                                                    : "text-emerald-600"
                                            }`}
                                        >
                                            {rowFeedback.text}
                                        </p>
                                    )}
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <select
                                        value={
                                            selectedRoles[user.id] ??
                                            "ROLE_USER"
                                        }
                                        onChange={(e) =>
                                            setSelectedRoles((prev) => ({
                                                ...prev,
                                                [user.id]: e.target.value,
                                            }))
                                        }
                                        aria-label={`Select role for ${user.username}`}
                                        className="h-9 rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                                    >
                                        {roleOptions.map((opt) => (
                                            <option
                                                key={opt.value}
                                                value={opt.value}
                                            >
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>

                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() =>
                                            handleUpdateRole(user.id)
                                        }
                                        disabled={isUpdating}
                                        className="rounded-full"
                                    >
                                        {isUpdating && (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        )}
                                        <span>Update role</span>
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
