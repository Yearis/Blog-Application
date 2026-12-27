"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const queryClient = useQueryClient();
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        try {
            const user = await apiFetch("/api/users/me");

            setCurrentUser(user);

            return user;
        } catch {
            setCurrentUser(null);
            return null;
        }
    }, []); // on every refresh

    // if this unmounts
    useEffect(() => {
        let active = true;

        async function loadUser() {
            try {
                await refreshUser();
            } finally {
                if (active) setLoading(false);
            }
        }

        loadUser();

        return () => {
            active = false;
        };
    }, [refreshUser]);

    const logout = useCallback(async () => {
        try {
            await apiFetch("/api/auth/logout", { method: "POST" });
        } finally {
            setCurrentUser(null);
            queryClient.clear();
        }
    }, [queryClient]);

    return (
        <AuthContext.Provider
            value={{ currentUser, loading, refreshUser, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }

    return context;
}
