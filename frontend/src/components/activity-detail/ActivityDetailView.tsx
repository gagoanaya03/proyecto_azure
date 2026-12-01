'use client';

import Link from 'next/link';
import { ArrowLeft, Bot, Loader2, RefreshCw } from 'lucide-react';
import { InferenceOriginBadge } from '@/components/ui/InferenceOriginBadge';
import { MethodologicalNotice } from '@/components/ui/MethodologicalNotice';
import { formatDateShort, formatDateTime } from '@/lib/formatters';
import { ClassificationCard } from './ClassificationCard';
import { FrozenPredictorsGrid } from './FrozenPredictorsGrid';
import { RegressionCard } from './RegressionCard';
import { useActivityDetail } from './useActivityDetail';

interface ActivityDetailViewProps {
  idOrCode: string;
}

export function ActivityDetailView({ idOrCode }: ActivityDetailViewProps) {
  const { activity, loading, predicting, error, rerunPrediction } =
    useActivityDetail(idOrCode);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-56 animate-pulse rounded-xl bg-white" />
          <div className="h-56 animate-pulse rounded-xl bg-white" />
        </div>
      </div>
    );
  }

  if (error || !activity) {
    return (
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver al Panel Operativo
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          {error ?? 'No se encontró la actividad solicitada.'}
        </div>
      </div>
    );
  }

  const latest = activity.ultimaPrediccion;

  return (
    <div className="animate-page-enter space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al Panel Operativo
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
              {activity.codigo}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {activity.titulo}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Proyecto: <strong>{activity.proyecto.nombre}</strong> · Asignado a:{' '}
            <strong>{activity.practicante.codigo}</strong> (
            {activity.practicante.cicloAcademico}
            {activity.practicante.githubUser
              ? ` · ${activity.practicante.githubUser}`
              : ''}
            ) · Asignación: {formatDateShort(activity.fechaAsignacion)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {latest && <InferenceOriginBadge origen={latest.origen_inferencia} />}
          <button
            type="button"
            onClick={() => void rerunPrediction()}
            disabled={predicting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {predicting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Recalcular inferencia
          </button>
          <Link
            href={`/asistente?actividadId=${encodeURIComponent(activity.codigo)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            Analizar actividad con Asistente IA
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ClassificationCard prediccion={latest} />
        <RegressionCard
          esfuerzoEstimado={activity.esfuerzo_estimado_horas}
          plazoHoras={activity.plazo_horas}
          prediccion={latest}
        />
      </div>

      <MethodologicalNotice />

      <FrozenPredictorsGrid activity={activity} />

      {activity.predicciones.length > 0 && (
        <section
          aria-labelledby="pred-history-title"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2
            id="pred-history-title"
            className="mb-3 text-sm font-semibold text-slate-900"
          >
            Historial de ejecuciones predictivas ({activity.predicciones.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Clase</th>
                  <th className="px-3 py-2">Probabilidad</th>
                  <th className="px-3 py-2">Esfuerzo Predicho</th>
                  <th className="px-3 py-2">Origen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activity.predicciones.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 text-slate-600">
                      {formatDateTime(p.fecha_prediccion)}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                      {p.incumple_plazo === 1
                        ? '1 (Riesgo)'
                        : '0 (Cumple)'}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {(p.probabilidad_incumplimiento * 100).toFixed(1)} %
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {p.esfuerzo_predicho_horas.toFixed(1)} h
                    </td>
                    <td className="px-3 py-2">
                      <InferenceOriginBadge origen={p.origen_inferencia} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
