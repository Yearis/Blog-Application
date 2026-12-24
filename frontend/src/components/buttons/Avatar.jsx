import { Button } from "@/components/ui/button";
import { UserRound } from "lucide-react";

export default function Avatar({ user = null }) {
    return <Button>{user === null ? <UserRound /> : user[0]}</Button>;
}
