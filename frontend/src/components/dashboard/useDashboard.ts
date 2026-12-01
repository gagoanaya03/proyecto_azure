'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, ApiRequestError } from '@/lib/api-client';
import { ActivitiesListResponse } from '@/types/domain';

export interface DashboardFilterState {
  area: string;
  complejidad: string;
  riesgo: string;
  search: string;
  sortBy: string;
}

export function useDashboard() {
  const [filters, setFilters] = useState<DashboardFilterState>({
    area: '',
    complejidad: '',
    riesgo: '',
    search: '',
    sortBy: 'riesgo_desc',
  });
  const [data, setData] = useState<ActivitiesListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getActivities({
        area: filters.area || undefined,
        complejidad: filters.complejidad || undefined,
        riesgo: filters.riesgo || undefined,
        search: filters.search.trim() || undefined,
        sortBy: filters.sortBy || undefined,
      });
      setData(response);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'No se pudo cargar el listado de actividades desde el backend.',
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const isFirstLoad = useRef(true);

  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      void fetchActivities();
      return;
    }

    const delay = filters.search ? 180 : 0;
    if (delay === 0) {
      void fetchActivities();
      return;
    }

    const timer = setTimeout(() => {
      void fetchActivities();
    }, delay);
    return () => clearTimeout(timer);
  }, [fetchActivities, filters.search]);

  const resetFilters = () => {
    setFilters({
      area: '',
      complejidad: '',
      riesgo: '',
      search: '',
      sortBy: 'riesgo_desc',
    });
  };

  return {
    filters,
    setFilters,
    resetFilters,
    data,
    loading,
    error,
    refresh: fetchActivities,
  };
}
