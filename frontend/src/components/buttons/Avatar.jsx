import { Button } from "@/components/ui/button";
import { UserRound } from "lucide-react";

export default function Avatar({ user = null, className, ...props }) {
    const initial =
        typeof user === "string"
            ? user[0]?.toUpperCase()
            : user?.username?.[0]?.toUpperCase();

    return (
        <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="User profile"
            className={`rounded-full font-semibold ${className ?? ""}`}
            {...props}
        >
            {initial ? initial : <UserRound className="h-4 w-4" />}
        </Button>
    );
}
