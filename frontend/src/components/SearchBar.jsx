"use client";

import { Button } from "@/components/ui/button";
import { Search, SendHorizonalIcon } from "lucide-react";
import { useRef, useState } from "react";

export default function SearchBar() {
    const formRef = useRef(null);

    const [query, setQuery] = useState("");
    const [isBlurred, setIsBlurred] = useState(true);

    const hasQuery = query.trim().length > 0;

    // if focus shifts to another ele but if its still isndie the form then blurr is false
    // if its outside the form then its a blur and button is hidden
    function handleBlur(e) {
        if (!formRef.current?.contains(e.relatedTarget)) setIsBlurred(true);
    }

    function handleSubmit(e) {
        e.preventDefault();

        if (!hasQuery) return;
    }

    return (
        // everything is inside the searchbar
        <form
            ref={formRef}
            onFocus={() => setIsBlurred(false)}
            onBlur={handleBlur}
            onSubmit={handleSubmit}
        >
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />

            <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search X"
            />

            {!isBlurred && (
                <Button type="submit" disabled={!hasQuery}>
                    <SendHorizonalIcon />
                </Button>
            )}
        </form>
    );
}
