'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient, ApiRequestError } from '@/lib/api-client';
import { ActividadDetail } from '@/types/domain';

export function useActivityDetail(idOrCode: string) {
  const [activity, setActivity] = useState<ActividadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getActivityById(idOrCode);
      setActivity(data);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'No se pudo obtener el detalle de la actividad.',
      );
    } finally {
      setLoading(false);
    }
  }, [idOrCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const rerunPrediction = async () => {
    if (!activity) return;
    setPredicting(true);
    setError(null);
    try {
      await apiClient.runPrediction(activity.id);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'No se pudo recalcular la inferencia dual.',
      );
    } finally {
      setPredicting(false);
    }
  };

  return {
    activity,
    loading,
    predicting,
    error,
    rerunPrediction,
  };
}
