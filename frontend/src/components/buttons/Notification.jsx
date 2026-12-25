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
            className={`relative rounded-full ${className ?? ""}`}
            {...props}
        >
            <Bell className="h-5 w-5" />

            {hasUnread && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />
            )}
        </Button>
    );
}
