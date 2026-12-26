"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/src/lib/api";


export function useApiData(path, { initialData = null, enabled = true } = {}) {
    const isEnabled = Boolean(enabled && path);

    const query = useQuery({
        queryKey: ["api", path],
        queryFn: () => apiFetch(path),
        enabled: isEnabled,
    });

    return {
        data: query.data ?? initialData,
        loading: isEnabled ? query.isLoading : false,
        error: query.error?.message || null,
        isFetching: query.isFetching,
        refetch: query.refetch,
    };
}
