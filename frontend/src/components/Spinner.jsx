import { Loader2 } from "lucide-react";

export default function Spinner({
    label = "",
    size = "md",
    className = "",
}) {
    const iconSize =
        size === "sm" ? "h-4 w-4" : size === "lg" ? "h-7 w-7" : "h-5 w-5";

    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-center gap-2 text-sm text-muted-foreground ${className}`}
        >
            <Loader2 className={`${iconSize} animate-spin`} />
            {label && <span>{label}</span>}
        </div>
    );
}
