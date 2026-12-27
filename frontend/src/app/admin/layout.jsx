"use client";

import AdminSideBar from "@/src/components/bars/AdminSideBar";
import ForbiddenView from "@/src/components/ForbiddenView";
import Spinner from "@/src/components/Spinner";
import { useAuth } from "@/src/context/AuthContext";
import { isAdminUser } from "@/src/lib/roles";

export default function AdminLayout({ children }) {
    const { currentUser, loading } = useAuth();

    if (loading) {
        return <Spinner label="Checking permissions..." className="py-16" />;
    }

    if (!currentUser || !isAdminUser(currentUser)) {
        return (
            <ForbiddenView
                title="You don't have permission to access this"
                description="The admin dashboard is restricted to administrators only."
            />
        );
    }

    return (
        <div className="flex min-h-[calc(100vh-3.5rem)] w-full flex-col md:flex-row">
            <AdminSideBar />
            <div className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</div>
        </div>
    );
}
