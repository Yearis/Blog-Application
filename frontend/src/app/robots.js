const SITE_URL = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export default function robots() {
    return {
        rules: [
            {
                userAgent: "*",
                allow: ["/", "/following", "/search", "/post/", "/profile/"],
                disallow: [
                    "/admin/",
                    "/settings",
                    "/appeals",
                    "/notifications",
                    "/history",
                    "/liked",
                    "/saved",
                    "/banned",
                    "/profile/edit",
                    "/profile/connections",
                    "/post/create",
                    "/post/*/edit",
                    "/verify",
                ],
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
