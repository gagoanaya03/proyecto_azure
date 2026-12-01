'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, ApiRequestError } from '@/lib/api-client';
import {
  AreaOperativa,
  CatalogsResponse,
  NivelComplejidad,
} from '@/types/domain';

export interface ActivityFormState {
  titulo: string;
  proyectoId: string;
  practicanteId: string;
  area: AreaOperativa;
  tipo_actividad: string;
  complejidad: NivelComplejidad;
  esfuerzo_estimado_horas: string;
  plazo_horas: string;
  carga_trabajo_horas: string;
  disponibilidad_horas_dia: string;
  dependencias_pendientes: string;
}

export function useActivityForm() {
  const router = useRouter();
  const [catalogs, setCatalogs] = useState<CatalogsResponse | null>(null);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<ActivityFormState>({
    titulo: '',
    proyectoId: '',
    practicanteId: '',
    area: 'Desarrollo',
    tipo_actividad: 'Integración de API REST',
    complejidad: 'Media',
    esfuerzo_estimado_horas: '10',
    plazo_horas: '16',
    carga_trabajo_horas: '4',
    disponibilidad_horas_dia: '6',
    dependencias_pendientes: '0',
  });

  useEffect(() => {
    let active = true;
    apiClient
      .getCatalogs()
      .then((res) => {
        if (!active) return;
        setCatalogs(res);
        setForm((prev) => {
          const defaultArea = res.dominio.areas[0] ?? 'Desarrollo';
          const defaultTipo =
            res.dominio.tiposActividadPorArea[defaultArea]?.[0] ?? '';
          return {
            ...prev,
            proyectoId: prev.proyectoId || res.proyectos[0]?.id || '',
            practicanteId: prev.practicanteId || res.practicantes[0]?.id || '',
            area: defaultArea,
            tipo_actividad: defaultTipo,
          };
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiRequestError
            ? err.message
            : 'No se pudieron cargar los catálogos desde el backend.',
        );
      })
      .finally(() => {
        if (active) setLoadingCatalogs(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const tiposDisponibles = useMemo(() => {
    if (!catalogs) return [];
    return catalogs.dominio.tiposActividadPorArea[form.area] ?? [];
  }, [catalogs, form.area]);

  const handleAreaChange = (newArea: AreaOperativa) => {
    const nextTipos = catalogs?.dominio.tiposActividadPorArea[newArea] ?? [];
    setForm((prev) => ({
      ...prev,
      area: newArea,
      tipo_actividad: nextTipos[0] ?? '',
    }));
  };

  const validateClientSide = (): string | null => {
    if (!form.titulo.trim()) return 'Ingresa un título descriptivo para la actividad.';
    if (!form.proyectoId) return 'Selecciona un proyecto.';
    if (!form.practicanteId) return 'Selecciona un practicante asignado.';
    if (!form.tipo_actividad) return 'Selecciona un tipo de actividad válido para el área.';

    const esfuerzo = Number(form.esfuerzo_estimado_horas);
    const plazo = Number(form.plazo_horas);
    const carga = Number(form.carga_trabajo_horas);
    const disp = Number(form.disponibilidad_horas_dia);
    const dep = Number(form.dependencias_pendientes);

    if (Number.isNaN(esfuerzo) || esfuerzo <= 0) {
      return 'esfuerzo_estimado_horas debe ser un número mayor que 0.';
    }
    if (Number.isNaN(plazo) || plazo <= 0) {
      return 'plazo_horas debe ser mayor que 0 (horas laborables disponibles).';
    }
    if (Number.isNaN(carga) || carga < 0) {
      return 'carga_trabajo_horas debe ser mayor o igual a 0.';
    }
    if (Number.isNaN(disp) || disp < 0.5 || disp > 8) {
      return 'disponibilidad_horas_dia debe estar entre 0.5 y 8.0 horas/día.';
    }
    if (!Number.isInteger(dep) || dep < 0) {
      return 'dependencias_pendientes debe ser un número entero mayor o igual a 0.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateClientSide();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await apiClient.createActivity({
        titulo: form.titulo.trim(),
        proyectoId: form.proyectoId,
        practicanteId: form.practicanteId,
        area: form.area,
        tipo_actividad: form.tipo_actividad,
        complejidad: form.complejidad,
        esfuerzo_estimado_horas: Number(form.esfuerzo_estimado_horas),
        plazo_horas: Number(form.plazo_horas),
        carga_trabajo_horas: Number(form.carga_trabajo_horas),
        disponibilidad_horas_dia: Number(form.disponibilidad_horas_dia),
        dependencias_pendientes: Number(form.dependencias_pendientes),
        autoPredict: true,
      });

      router.push(`/actividades/${encodeURIComponent(created.codigo)}`);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Ocurrió un error al registrar y evaluar la actividad.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return {
    catalogs,
    loadingCatalogs,
    form,
    setForm,
    tiposDisponibles,
    handleAreaChange,
    handleSubmit,
    submitting,
    error,
  };
}
