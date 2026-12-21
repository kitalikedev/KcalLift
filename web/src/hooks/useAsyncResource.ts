"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DependencyList,
} from "react";

export type AsyncLoadResult<T> =
  | { data: T; error?: never }
  | { data?: never; error: string };

export function useAsyncResource<T>(
  loader: () => Promise<AsyncLoadResult<T>>,
  initialData: T,
  deps: DependencyList,
) {
  const [data, setData] = useState<T>(initialData);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const hasLoadedRef = useRef(false);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const reload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (hasLoadedRef.current) {
        setIsRefreshing(true);
      } else {
        setIsInitialLoading(true);
      }
      setError(null);

      const res = await loaderRef.current();
      if (cancelled) return;

      if (typeof res.error === "string") {
        setError(res.error);
      } else if (res.data !== undefined) {
        hasLoadedRef.current = true;
        setData(res.data);
      }
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, refreshTick]);

  return {
    data,
    setData,
    isInitialLoading,
    isRefreshing,
    error,
    setError,
    reload,
  };
}

export function useFilterState<T extends Record<string, unknown>>(defaults: T) {
  const [filters, setFilters] = useState<T>(defaults);

  const updateFilter = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setFilters(defaults);
  }, [defaults]);

  return { filters, updateFilter, clearFilters };
}
