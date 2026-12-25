"use client";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    // DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { LogOut, Settings, User } from "lucide-react";
import Link from "next/link";

export default function AvatarMenu({ trigger }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={trigger} />

            <DropdownMenuContent align="end">
                <DropdownMenuItem render={<Link href="/profile" />}>
                    <User /> Profile
                </DropdownMenuItem>

                {/* <DropdownMenuSeparator /> */}

                <DropdownMenuItem render={<Link href="/settings" />}>
                    <Settings />
                    Settings
                </DropdownMenuItem>

                {/* <DropdownMenuSeparator /> */}

                {/* <DropdownMenuItem variant="destructive" onClick={onLogout}> */}
                <DropdownMenuItem variant="destructive">
                    <LogOut />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
