import "@/src/globals.css";

import { Inter } from "next/font/google";
import NavBar from "@/src/components/bars/NavBar";
import MobileNavBar from "@/src/components/bars/MobileNavBar";
import BannedBanner from "@/src/components/bars/BannedBanner";
import SideBar from "@/src/components/bars/SideBar";
import MobileBottomBar from "@/src/components/bars/MobileBottomBar";
import QueryProvider from "@/src/components/providers/QueryProvider";
import NotificationProvider from "@/src/components/providers/NotificationProvider";
import { AuthProvider } from "../context/AuthContext";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

export const metadata = {
    metadataBase: new URL(
        (
            process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
        ).replace(/\/+$/, ""),
    ),
    title: {
        default: "NeXus",
        template: "%s | NeXus",
    },
    description:
        "A community blogging platform for sharing posts, discussions, and ideas.",
    keywords: ["blog", "community", "discussions", "articles", "NeXus"],
    icons: {
        icon: "/icon.svg",
        shortcut: "/icon.svg",
        apple: "/icon.svg",
    },
    openGraph: {
        title: "NeXus",
        description:
            "A community blogging platform for sharing posts, discussions, and ideas.",
        siteName: "NeXus",
        type: "website",
    },
    twitter: {
        card: "summary",
        title: "NeXus",
        description:
            "A community blogging platform for sharing posts, discussions, and ideas.",
    },
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={inter.variable} suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`,
                    }}
                />
            </head>
            <body className="min-h-screen bg-background font-sans text-foreground antialiased transition-colors duration-200">
                <QueryProvider>
                    <AuthProvider>
                        <NotificationProvider>
                            <NavBar />
                            <MobileNavBar />
                            <BannedBanner />

                            <div className="flex min-h-[calc(100vh-3.5rem)] w-full">
                                <SideBar />

                                <main className="min-w-0 flex-1 pb-20 md:pb-10">
                                    {children}
                                </main>
                            </div>
                            <MobileBottomBar />
                        </NotificationProvider>
                    </AuthProvider>
                </QueryProvider>
            </body>
        </html>
    );
}
