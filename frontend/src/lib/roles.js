export function isAdminUser(user) {
    if (!user || !Array.isArray(user.roles)) return false;

    return (
        user.roles.includes("ROLE_ADMIN") ||
        user.roles.includes("ROLE_SUPER_ADMIN")
    );
}
