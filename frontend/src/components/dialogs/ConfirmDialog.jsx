"use client";

import { useEffect } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ConfirmDialog({
    open,
    title = "Are you sure?",
    description = "",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    destructive = false,
    loading = false,
    onConfirm,
    onCancel,
}) {
    useEffect(() => {
        if (!open) return;

        function handleKeyDown(e) {
            if (e.key === "Escape" && !loading) {
                onCancel?.();
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [open, loading, onCancel]);

    if (!open) return null;

    return (
        <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => {
                if (!loading) onCancel?.();
            }}
        >
            <div
                className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={() => {
                        if (!loading) onCancel?.();
                    }}
                    aria-label="Close dialog"
                    className="absolute right-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>

                <h2
                    id="confirm-dialog-title"
                    className={`text-lg font-semibold ${
                        destructive ? "text-destructive" : "text-foreground"
                    }`}
                >
                    {title}
                </h2>

                {description && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {description}
                    </p>
                )}

                <div className="mt-6 flex items-center justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onCancel}
                        disabled={loading}
                        className="rounded-full px-4"
                    >
                        {cancelLabel}
                    </Button>

                    <Button
                        type="button"
                        variant={destructive ? "destructive" : "default"}
                        size="sm"
                        onClick={onConfirm}
                        disabled={loading}
                        className="rounded-full px-4"
                    >
                        {loading && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span>{confirmLabel}</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}
