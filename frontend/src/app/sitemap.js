const SITE_URL = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export default function sitemap() {
    const now = new Date();

    const routes = [
        { path: "", changeFrequency: "daily", priority: 1.0 },
        { path: "/following", changeFrequency: "daily", priority: 0.8 },
        { path: "/search", changeFrequency: "weekly", priority: 0.7 },
        { path: "/login", changeFrequency: "monthly", priority: 0.4 },
        { path: "/register", changeFrequency: "monthly", priority: 0.4 },
        { path: "/forgot-password", changeFrequency: "monthly", priority: 0.2 },
    ];

    return routes.map((route) => ({
        url: `${SITE_URL}${route.path}`,
        lastModified: now,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
    }));
}
