"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    LogIn,
    LogOut,
    Scale,
    Settings,
    User,
    UserPlus,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/src/context/AuthContext";

export default function AvatarMenu({ trigger }) {
    const router = useRouter();
    const { currentUser, logout } = useAuth();

    async function handleLogout() {
        await logout();
        router.push("/login");
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={trigger} />

            <DropdownMenuContent align="end">
                {currentUser ? (
                    <>
                        <DropdownMenuItem
                            render={
                                <Link href={`/profile/${currentUser.id}`} />
                            }
                        >
                            <User /> Profile
                        </DropdownMenuItem>

                        <DropdownMenuItem render={<Link href="/settings" />}>
                            <Settings /> Settings
                        </DropdownMenuItem>

                        <DropdownMenuItem render={<Link href="/appeals" />}>
                            <Scale /> My Appeals
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                            variant="destructive"
                            onClick={handleLogout}
                        >
                            <LogOut /> Log out
                        </DropdownMenuItem>
                    </>
                ) : (
                    <>
                        <DropdownMenuItem render={<Link href="/login" />}>
                            <LogIn /> Log in
                        </DropdownMenuItem>

                        <DropdownMenuItem render={<Link href="/register" />}>
                            <UserPlus /> Register
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
