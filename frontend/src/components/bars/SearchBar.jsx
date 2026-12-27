"use client";

import { Button } from "@/components/ui/button";
import { Search, SendHorizonalIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function SearchBar() {
    const router = useRouter();
    const pathname = usePathname();

    const formRef = useRef(null);
    const prevPathRef = useRef("/");

    const [query, setQuery] = useState("");
    const [isBlurred, setIsBlurred] = useState(true);

    const hasQuery = query.trim().length > 0;

    useEffect(() => {
        if (pathname && pathname !== "/search") {
            prevPathRef.current = pathname;
        }
    }, [pathname]);

    // if focus shifts to another ele but if its still inside the form then blur is false
    // if its outside the form then its a blur and button is hidden
    function handleBlur(e) {
        if (!formRef.current?.contains(e.relatedTarget)) setIsBlurred(true);
    }

    function handleChange(e) {
        const nextValue = e.target.value;
        setQuery(nextValue);

        if (!nextValue.trim() && pathname === "/search") {
            router.replace(prevPathRef.current || "/");
        }
    }

    function handleSubmit(e) {
        e.preventDefault();

        if (!hasQuery) return;

        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }

    return (
        <form
            ref={formRef}
            onFocus={() => setIsBlurred(false)}
            onBlur={handleBlur}
            onSubmit={handleSubmit}
            className="relative flex w-full max-w-md items-center"
        >
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />

            <input
                value={query}
                onChange={handleChange}
                placeholder="Search posts and people..."
                className="h-9 w-full rounded-full border border-border bg-secondary/50 pl-9 pr-11 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-ring focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/30"
            />

            {!isBlurred && (
                <Button
                    type="submit"
                    size="icon-xs"
                    variant="ghost"
                    disabled={!hasQuery}
                    aria-label="Search"
                    className="absolute right-1.5 rounded-full"
                >
                    <SendHorizonalIcon className="h-3.5 w-3.5" />
                </Button>
            )}
        </form>
    );
}
