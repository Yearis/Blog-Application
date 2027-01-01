"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Bell, X } from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";
import { useApiData } from "@/src/hooks/useApiData";
import { apiFetch } from "@/src/lib/api";

const NOTIF_LIST_PATH = "/api/notifications?pageNo=0&pageSize=10";
const NOTIF_LIST_KEY = ["api", NOTIF_LIST_PATH];
const UNREAD_COUNT_PATH = "/api/notifications/unread-count";
const UNREAD_COUNT_KEY = ["api", UNREAD_COUNT_PATH];

const NotificationContext = createContext(null);

function isNotificationQuery(query) {
    const secondSegment = query.queryKey?.[1];

    return (
        Array.isArray(query.queryKey) &&
        query.queryKey[0] === "api" &&
        typeof secondSegment === "string" &&
        secondSegment.startsWith("/api/notifications")
    );
}

function updateCachedList(oldData, updater) {
    if (!oldData) return oldData;

    if (Array.isArray(oldData)) {
        return updater(oldData);
    }

    if (Array.isArray(oldData.pages)) {
        return {
            ...oldData,
            pages: oldData.pages.map((page) =>
                Array.isArray(page) ? updater(page) : page,
            ),
        };
    }

    return oldData;
}

function prependNotification(oldData, newNotif) {
    if (!oldData) return oldData;

    if (Array.isArray(oldData)) {
        if (oldData.some((n) => n.id === newNotif.id)) return oldData;
        return [newNotif, ...oldData];
    }

    if (Array.isArray(oldData.pages)) {
        const exists = oldData.pages.some(
            (page) =>
                Array.isArray(page) && page.some((n) => n.id === newNotif.id),
        );
        if (exists) return oldData;

        const [firstPage = [], ...restPages] = oldData.pages;
        return {
            ...oldData,
            pages: [[newNotif, ...firstPage], ...restPages],
        };
    }

    return oldData;
}

export default function NotificationProvider({ children }) {
    const { currentUser, loading: authLoading } = useAuth();
    const queryClient = useQueryClient();
    const [toasts, setToasts] = useState([]);

    const {
        data: notifications,
        loading,
        error,
    } = useApiData(NOTIF_LIST_PATH, {
        initialData: [],
        enabled: !authLoading && Boolean(currentUser),
    });

    const { data: unreadData } = useApiData(UNREAD_COUNT_PATH, {
        initialData: { count: 0 },
        enabled: !authLoading && Boolean(currentUser),
    });

    const unreadCount =
        typeof unreadData?.count === "number"
            ? unreadData.count
            : notifications.filter((n) => !n.isRead).length;
    const hasUnread = unreadCount > 0;

    const dismissToast = useCallback((toastId) => {
        setToasts((prev) => prev.filter((t) => t.toastId !== toastId));
    }, []);

    const showToast = useCallback(
        (notif) => {
            const toastId = notif.id ?? `${Date.now()}-${Math.random()}`;
            setToasts((prev) => [
                {
                    toastId,
                    message: notif.message || "New notification",
                    variant: notif.variant || "default",
                },
                ...prev.slice(0, 3),
            ]);

            setTimeout(() => {
                dismissToast(toastId);
            }, 5000);
        },
        [dismissToast],
    );

    const showErrorToast = useCallback(
        (message) => {
            showToast({
                id: `err-${Date.now()}-${Math.random()}`,
                message: message || "Something went wrong.",
                variant: "error",
            });
        },
        [showToast],
    );

    useEffect(() => {
        if (!currentUser) return;

        const url =
            (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "") +
            "/api/notifications/stream";

        const eventSource = new EventSource(url, { withCredentials: true });

        eventSource.addEventListener("notification", (event) => {
            try {
                const newNotif = JSON.parse(event.data);

                if (!newNotif) return;

                queryClient.setQueriesData(
                    { predicate: isNotificationQuery },
                    (oldData) => prependNotification(oldData, newNotif),
                );

                queryClient.setQueryData(NOTIF_LIST_KEY, (oldData) =>
                    prependNotification(oldData ?? [], newNotif),
                );

                queryClient.setQueryData(UNREAD_COUNT_KEY, (oldData) => ({
                    count: (oldData?.count ?? 0) + 1,
                }));

                showToast(newNotif);
            } catch {
                // Ignore malformed SSE payloads
            }
        });

        return () => eventSource.close();
    }, [currentUser, queryClient, showToast]);

    const markAsRead = useCallback(
        async (id) => {
            const target = notifications.find((n) => n.id === id);
            queryClient.setQueriesData(
                { predicate: isNotificationQuery },
                (oldData) =>
                    updateCachedList(oldData, (list) =>
                        list.map((n) =>
                            n.id === id ? { ...n, isRead: true } : n,
                        ),
                    ),
            );
            if (!target || !target.isRead) {
                queryClient.setQueryData(UNREAD_COUNT_KEY, (oldData) => ({
                    count: Math.max(0, (oldData?.count ?? 0) - 1),
                }));
            }

            try {
                await apiFetch(`/api/notifications/${id}/read`, {
                    method: "PATCH",
                });
            } catch {
                queryClient.invalidateQueries({
                    predicate: isNotificationQuery,
                });
            }
        },
        [notifications, queryClient],
    );

    const markAllAsRead = useCallback(async () => {
        queryClient.setQueriesData(
            { predicate: isNotificationQuery },
            (oldData) =>
                updateCachedList(oldData, (list) =>
                    list.map((n) => ({ ...n, isRead: true })),
                ),
        );
        queryClient.setQueryData(UNREAD_COUNT_KEY, { count: 0 });

        try {
            await apiFetch("/api/notifications/read-all", {
                method: "PATCH",
            });
        } catch {
            queryClient.invalidateQueries({
                predicate: isNotificationQuery,
            });
        }
    }, [queryClient]);

    const deleteNotification = useCallback(
        async (id) => {
            const target = notifications.find((n) => n.id === id);
            queryClient.setQueriesData(
                { predicate: isNotificationQuery },
                (oldData) =>
                    updateCachedList(oldData, (list) =>
                        list.filter((n) => n.id !== id),
                    ),
            );
            if (target && !target.isRead) {
                queryClient.setQueryData(UNREAD_COUNT_KEY, (oldData) => ({
                    count: Math.max(0, (oldData?.count ?? 0) - 1),
                }));
            }

            try {
                await apiFetch(`/api/notifications/${id}`, {
                    method: "DELETE",
                });
            } catch {
                queryClient.invalidateQueries({
                    predicate: isNotificationQuery,
                });
            }
        },
        [notifications, queryClient],
    );

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadCount,
                hasUnread,
                loading,
                error,
                markAsRead,
                markAllAsRead,
                deleteNotification,
                showErrorToast,
            }}
        >
            {children}

            {toasts.length > 0 && (
                <div
                    aria-live="polite"
                    className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2"
                >
                    {toasts.map((toast) => (
                        <div
                            key={toast.toastId}
                            className={`pointer-events-auto relative rounded-xl border bg-card p-3.5 pl-9 shadow-lg ${
                                toast.variant === "error"
                                    ? "border-destructive/40"
                                    : "border-border"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => dismissToast(toast.toastId)}
                                aria-label="Dismiss notification"
                                className="absolute left-2.5 top-2.5 inline-flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>

                            <div className="flex items-start gap-2.5">
                                {toast.variant === "error" ? (
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                                ) : (
                                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                )}
                                <p
                                    className={`text-sm leading-snug ${
                                        toast.variant === "error"
                                            ? "text-destructive"
                                            : "text-foreground"
                                    }`}
                                >
                                    {toast.message}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </NotificationContext.Provider>
    );
}

export function useNotif() {
    const context = useContext(NotificationContext);

    if (!context) {
        throw new Error("useNotif must be used within a NotificationProvider");
    }

    return context;
}
