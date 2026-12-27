import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Notification({
    hasUnread = true,
    className,
    ...props
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Notifications"
            className={`relative h-8.5 w-8.5 cursor-pointer rounded-full border border-border/80 bg-secondary/60 text-foreground shadow-xs transition-all duration-150 hover:border-foreground/25 hover:bg-secondary active:scale-95 ${className ?? ""}`}
            {...props}
        >
            <Bell className="h-4.5 w-4.5" />

            {hasUnread && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-card" />
            )}
        </Button>
    );
}
