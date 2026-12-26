import "@/src/globals.css";

import NavBar from "@/src/components/bars/NavBar";
import SideBar from "@/src/components/bars/SideBar";
import { AuthProvider } from "../context/AuthContext";

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-background text-foreground antialiased">
                <AuthProvider>
                    <NavBar />

                    <div className="mx-auto flex w-full max-w-7xl">
                        <SideBar />

                        <main className="min-w-0 flex-1">{children}</main>
                    </div>
                </AuthProvider>
            </body>
        </html>
    );
}
