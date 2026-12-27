"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import SearchBar from "@/src/components/bars/SearchBar";
import MobileSideBar from "@/src/components/bars/MobileSideBar";

export default function MobileNavBar() {
    const [drawerOpen, setDrawerOpen] = useState(false);

    return (
        <>
            <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 shadow-[0_1px_3px_rgba(0,0,0,0.04)] backdrop-blur-md md:hidden">
                <nav className="flex h-14 w-full items-center gap-2.5 px-3">
                    <button
                        type="button"
                        onClick={() => setDrawerOpen(true)}
                        aria-label="Open menu"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-secondary/60 text-foreground transition-colors hover:bg-secondary active:scale-95"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <div className="flex min-w-0 flex-1">
                        <SearchBar />
                    </div>
                </nav>
            </header>

            <MobileSideBar
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
            />
        </>
    );
}
