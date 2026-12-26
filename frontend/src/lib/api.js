const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

// For XSRF token
function getCookie(name) {
    if (typeof document === "undefined") return null;

    const target = `${encodeURIComponent(name)}=`;
    const parts = document.cookie ? document.cookie.split(";") : [];

    for (const part of parts) {
        const row = part.trim();

        if (row.startsWith(target)) {
            const rawValue = row.slice(target.length);

            try {
                return decodeURIComponent(rawValue);
            } catch {
                return rawValue;
            }
        }
    }

    return null;
}

export async function apiFetch(path, options = {}) {
    const { body, headers: customHeaders, method = "GET", ...rest } = options;

    const headers = new Headers(customHeaders);

    const upperMethod = method.toUpperCase();

    if (
        body !== undefined &&
        body !== null &&
        typeof body === "object" &&
        !(body instanceof FormData)
    ) {
        if (!headers.has("Content-Type")) {
            headers.set("Content-Type", "application/json");
        }
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(upperMethod)) {
        const xsrfToken = getCookie("XSRF-TOKEN");

        if (xsrfToken && !headers.has("X-XSRF-TOKEN")) {
            headers.set("X-XSRF-TOKEN", xsrfToken);
        }
    }

    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    // our url we send to backend
    const url = `${BASE_URL}${normalizedPath}`;

    // call the method
    const res = await fetch(url, {
        ...rest,
        method: upperMethod,
        headers,
        credentials: "include",
        body:
            body !== undefined &&
            body !== null &&
            typeof body === "object" &&
            !(body instanceof FormData)
                ? JSON.stringify(body)
                : body,
    });

    const contentType = res.headers.get("content-type") || "";

    const payload = contentType.includes("application/json")
        ? await res.json().catch(() => null)
        : await res.text().catch(() => "");

    if (!res.ok) {
        const message =
            typeof payload === "object" && payload !== null
                ? payload.message || payload.error || JSON.stringify(payload)
                : payload || res.statusText || "Request failed";

        const err = new Error(message);
        err.status = res.status;
        err.data = payload;
        throw err;
    }

    return payload;
}
