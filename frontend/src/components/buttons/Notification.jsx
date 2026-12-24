import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Notification() {
    return (
        <Button>
            <Bell className="h-5 w-5" />

            {/* span for unread red dot indicator on top right */}
        </Button>
    );
}
