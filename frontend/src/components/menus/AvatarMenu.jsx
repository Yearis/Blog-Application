"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    LogIn,
    LogOut,
    Moon,
    Scale,
    Settings,
    Sun,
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

function ThemeSwitchRow({ isDark, onToggle }) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-md px-2.5 py-2">
            <div className="flex items-center gap-2.5">
                {isDark ? (
                    <Moon className="h-4 w-4 shrink-0 text-muted-foreground" />
                ) : (
                    <Sun className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <div className="flex flex-col leading-tight">
                    <span className="text-[15px] font-medium text-foreground">
                        Theme
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {isDark ? "Dark" : "Light"}
                    </span>
                </div>
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={isDark}
                aria-label="Toggle dark mode"
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle();
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    isDark ? "bg-primary" : "bg-input"
                }`}
            >
                <span
                    className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-sm transition-transform ${
                        isDark ? "translate-x-4" : "translate-x-0.5"
                    }`}
                />
            </button>
        </div>
    );
}

export default function AvatarMenu({ trigger }) {
    const router = useRouter();
    const { currentUser, logout } = useAuth();
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        queueMicrotask(() => {
            setIsDark(document.documentElement.classList.contains("dark"));
        });
    }, []);

    function handleToggleTheme() {
        const nextDark = !document.documentElement.classList.contains("dark");
        document.documentElement.classList.toggle("dark", nextDark);
        localStorage.setItem("theme", nextDark ? "dark" : "light");
        setIsDark(nextDark);
    }

    async function handleLogout() {
        await logout();
        router.push("/login");
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={trigger} />

            <DropdownMenuContent align="end" className="w-44 p-2">
                {currentUser ? (
                    <>
                        <DropdownMenuItem
                            className="gap-2.5 px-2.5 py-2 text-[15px]"
                            render={
                                <Link href={`/profile/${currentUser.id}`} />
                            }
                        >
                            <User /> Profile
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="gap-2.5 px-2.5 py-2 text-[15px]"
                            render={<Link href="/settings" />}
                        >
                            <Settings /> Settings
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="gap-2.5 px-2.5 py-2 text-[15px]"
                            render={<Link href="/appeals" />}
                        >
                            <Scale /> Notices
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <ThemeSwitchRow
                            isDark={isDark}
                            onToggle={handleToggleTheme}
                        />

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                            className="gap-2.5 px-2.5 py-2 text-[15px]"
                            variant="destructive"
                            onClick={handleLogout}
                        >
                            <LogOut /> Log out
                        </DropdownMenuItem>
                    </>
                ) : (
                    <>
                        <DropdownMenuItem
                            className="gap-2.5 px-2.5 py-2 text-[15px]"
                            render={<Link href="/login" />}
                        >
                            <LogIn /> Log in
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="gap-2.5 px-2.5 py-2 text-[15px]"
                            render={<Link href="/register" />}
                        >
                            <UserPlus /> Register
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <ThemeSwitchRow
                            isDark={isDark}
                            onToggle={handleToggleTheme}
                        />
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
