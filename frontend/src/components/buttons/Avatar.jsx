/* eslint-disable @next/next/no-img-element */
import { Button } from "@/components/ui/button";
import { UserRound } from "lucide-react";

export default function Avatar({ user = null, className, ...props }) {
    const isString = typeof user === "string";
    const initial = isString
        ? user[0]?.toUpperCase()
        : user?.username?.[0]?.toUpperCase();
    const avatarUrl =
        !isString && !user?.isBanned && !user?.isDeleted
            ? user?.avatarUrl || null
            : null;

    return (
        <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="User profile"
            className={`overflow-hidden rounded-full font-semibold ${className ?? ""}`}
            {...props}
        >
            {avatarUrl ? (
                <img
                    src={avatarUrl}
                    alt={user?.username || "User avatar"}
                    className="h-full w-full object-cover"
                />
            ) : initial ? (
                initial
            ) : (
                <UserRound className="h-4 w-4" />
            )}
        </Button>
    );
}
