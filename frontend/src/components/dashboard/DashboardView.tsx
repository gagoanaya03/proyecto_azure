'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PlusCircle, RefreshCw } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { InferenceOriginBadge } from '@/components/ui/InferenceOriginBadge';
import { MethodologicalNotice } from '@/components/ui/MethodologicalNotice';
import { ActividadItem } from '@/types/domain';
import { ActivitiesTable } from './ActivitiesTable';
import { ActivityCopilotDrawer } from './ActivityCopilotDrawer';
import { ActivityFilters } from './ActivityFilters';
import { AreaDistributionBar } from './AreaDistributionBar';
import { KpiSummaryCards } from './KpiSummaryCards';
import { useDashboard } from './useDashboard';

export function DashboardView() {
  const { filters, setFilters, resetFilters, data, loading, error, refresh } =
    useDashboard();
  const [copilotActivity, setCopilotActivity] = useState<ActividadItem | null>(
    null,
  );

  const latestOrigin =
    data?.items.find((i) => i.ultimaPrediccion)?.ultimaPrediccion
      ?.origen_inferencia ?? 'LOCAL_MODEL_FALLBACK';

  return (
    <div className="animate-page-enter space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Panel General de Actividades
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Planificación temprana y seguimiento preventivo de actividades en J&amp;S
            Periféricos S.A.C.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <InferenceOriginBadge origen={latestOrigin} />
          <Link
            href="/actividades/nueva"
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Registrar y evaluar
          </Link>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-xs hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reintentar
          </button>
        </div>
      )}

      {data ? (
        <>
          <KpiSummaryCards kpis={data.kpis} />
          <AreaDistributionBar
            distribucion={data.kpis.distribucionPorArea}
            selectedArea={filters.area}
            onSelectArea={(area) => setFilters({ ...filters, area })}
          />
        </>
      ) : loading ? (
        <>
          <section
            aria-label="Cargando indicadores"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="surface-card rounded-2xl border border-slate-200/80 p-5"
              >
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-200/80" />
                <div className="mt-3 h-7 w-1/3 animate-pulse rounded bg-slate-200/80" />
                <div className="mt-2.5 h-3 w-4/5 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </section>
          <div className="surface-card rounded-2xl border border-slate-200/80 p-5">
            <div className="h-4 w-48 animate-pulse rounded bg-slate-200/80" />
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      <ActivityFilters
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
      />

      {loading && !data ? (
        <div className="surface-card space-y-3 rounded-2xl border border-slate-200/80 p-6">
          <div className="h-5 w-1/4 animate-pulse rounded bg-slate-200/80" />
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-12 w-full animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <div
          className={`transition-opacity duration-200 ${
            loading ? 'opacity-65' : 'opacity-100'
          }`}
        >
          <ActivitiesTable
            items={data.items}
            onOpenCopilot={setCopilotActivity}
          />
        </div>
      ) : (
        <EmptyState
          title="No se encontraron actividades con esos filtros"
          description="Ajusta los criterios de búsqueda o registra una nueva actividad para ejecutar la inferencia predictiva dual."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Restablecer filtros
            </button>
          }
        />
      )}

      <MethodologicalNotice compact />

      <ActivityCopilotDrawer
        activity={copilotActivity}
        onClose={() => setCopilotActivity(null)}
      />
    </div>
  );
}
