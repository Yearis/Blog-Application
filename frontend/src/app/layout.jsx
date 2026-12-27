import "@/src/globals.css";

import NavBar from "@/src/components/bars/NavBar";
import BannedBanner from "@/src/components/bars/BannedBanner";
import SideBar from "@/src/components/bars/SideBar";
import QueryProvider from "@/src/components/providers/QueryProvider";
import NotificationProvider from "@/src/components/providers/NotificationProvider";
import { AuthProvider } from "../context/AuthContext";

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-background text-foreground antialiased">
                <QueryProvider>
                    <AuthProvider>
                        <NotificationProvider>
                            <NavBar />
                            <BannedBanner />

                            <div className="mx-auto flex w-full max-w-7xl">
                                <SideBar />

                                <main className="min-w-0 flex-1">
                                    {children}
                                </main>
                            </div>
                        </NotificationProvider>
                    </AuthProvider>
                </QueryProvider>
            </body>
        </html>
    );
}
