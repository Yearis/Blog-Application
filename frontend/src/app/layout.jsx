import "@/src/globals.css";

import NavBar from "@/src/components/NavBar";
import SideBar from "@/src/components/SideBar";

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body>
                <NavBar />

                <div>
                    <SideBar />

                    <main>{children}</main>
                </div>
            </body>
        </html>
    );
}
