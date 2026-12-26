"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/src/context/AuthContext";
import { apiFetch } from "@/src/lib/api";

const REPORT_CRITERIA = [
    { value: "SPAM", label: "Spam" },
    { value: "HARASSMENT", label: "Harassment" },
    { value: "HATE_SPEECH", label: "Hate speech" },
    { value: "EXPLICIT_CONTENT", label: "Explicit content" },
    { value: "VIOLENCE", label: "Violence" },
    { value: "OTHER", label: "Other" },
];

export default function ReportButton({
    endpoint,
    label = "Report",
    variant = "ghost",
    size = "xs",
    className = "",
}) {
    const router = useRouter();
    const { currentUser } = useAuth();
    const [submitting, setSubmitting] = useState(false);
    const [reported, setReported] = useState(false);
    const [error, setError] = useState("");

    async function handleReport(criteria) {
        if (!currentUser) {
            router.push("/login");
            return;
        }
        if (submitting || !endpoint) return;

        setError("");
        setSubmitting(true);
        try {
            await apiFetch(endpoint, {
                method: "POST",
                body: { criteria },
            });
            setReported(true);
            setTimeout(() => setReported(false), 2500);
        } catch (err) {
            setError(err?.message || "Could not submit report.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        type="button"
                        variant={variant}
                        size={size}
                        disabled={submitting}
                        aria-label={label}
                        className={className}
                    >
                        {reported ? (
                            <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-600">
                                    Reported
                                </span>
                            </>
                        ) : (
                            <>
                                <Flag className="h-3.5 w-3.5" />
                                <span>{label}</span>
                            </>
                        )}
                    </Button>
                }
            />

            <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    Report reason
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {REPORT_CRITERIA.map((item) => (
                    <DropdownMenuItem
                        key={item.value}
                        disabled={submitting}
                        onClick={() => handleReport(item.value)}
                    >
                        {item.label}
                    </DropdownMenuItem>
                ))}

                {error && (
                    <>
                        <DropdownMenuSeparator />
                        <p
                            role="alert"
                            className="px-2 py-1.5 text-xs text-destructive"
                        >
                            {error}
                        </p>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
