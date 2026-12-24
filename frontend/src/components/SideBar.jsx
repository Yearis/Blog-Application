import {
    House,
    RotateCcwClock,
    UsersRound,
    Bookmark,
    Heart,
} from "lucide-react";
import Link from "next/link";

export default function SideBar() {
    return (
        <div>
            {/* our recommendations/global */}
            <Link href={"/"}>
                <House /> Home
            </Link>

            {/* our personal following feed */}
            <Link href={""}>
                <UsersRound /> Following
            </Link>

            {/* History */}
            <Link href={""}>
                <RotateCcwClock /> History
            </Link>

            {/* Liked */}
            <Link href="">
                <Heart className="h-4 w-4" /> Liked
            </Link>

            {/* Saved */}
            <Link href="">
                <Bookmark className="h-4 w-4" /> Saved
            </Link>
        </div>
    );
}
