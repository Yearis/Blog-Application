"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "@/src/lib/api";

export function useInfiniteApiData(
    basePath,
    { pageSize = 10, enabled = true } = {},
) {
    const isEnabled = Boolean(enabled && basePath);

    const query = useInfiniteQuery({
        queryKey: ["api", basePath, pageSize],
        enabled: isEnabled,
        initialPageParam: 0,
        queryFn: ({ pageParam }) => {
            const separator = basePath.includes("?") ? "&" : "?";

            const url = `${basePath}${separator}pageNo=${pageParam}&pageSize=${pageSize}`;

            return apiFetch(url);
        },
        getNextPageParam: (lastPage, allPages) => {
            if (!Array.isArray(lastPage) || lastPage.length < pageSize) {
                return undefined;
            }

            return allPages.length;
        },
    });

    return {
        data: query.data?.pages.flat() ?? [],
        loading: isEnabled ? query.isLoading : false,
        loadingMore: query.isFetchingNextPage,
        error: query.error?.message || null,
        hasMore: Boolean(query.hasNextPage),
        loadMore: query.fetchNextPage,
        refetch: query.refetch,
    };
}
