/**
 * Returns the largest non-zero relative time unit:
 * year -> month -> day -> hour -> minute -> second.
 */
export function formatRelativeTime(dateInput) {
    if (!dateInput) return "";

    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return "";

    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

    const units = [
        { label: "y", seconds: 31536000 }, // 365 days
        { label: "mo", seconds: 2592000 }, // 30 days
        { label: "d", seconds: 86400 },
        { label: "h", seconds: 3600 },
        { label: "m", seconds: 60 },
        { label: "s", seconds: 1 },
    ];

    for (const unit of units) {
        const value = Math.floor(seconds / unit.seconds);
        if (value > 0) {
            return `${value}${unit.label} ago`;
        }
    }

    return "just now";
}
