"use client";
import Link from "next/link";
import SearchBar from "@/src/components/SearchBar";
import Notification from "@/src/components/buttons/Notification";
import Avatar from "@/src/components/buttons/Avatar";

export default function Navbar() {
    return (
        <nav>
            {/* Logo */}
            <Link href="/">X</Link>

            <SearchBar />

            {/* Buttons */}
            <div>
                <Link href="/post">+ Create Post</Link>

                <Notification />

                <Avatar />
            </div>
        </nav>
    );
}
