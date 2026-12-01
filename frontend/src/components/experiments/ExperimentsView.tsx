'use client';

import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { MethodologicalNotice } from '@/components/ui/MethodologicalNotice';
import { AzureMlEnvironmentCard } from './AzureMlEnvironmentCard';
import { ClassificationSection } from './ClassificationSection';
import { RegressionSection } from './RegressionSection';
import { useExperimentsSummary } from './useExperimentsSummary';

export function ExperimentsView() {
  const { data, loading, error, refresh } = useExperimentsSummary();

  return (
    <div className="animate-page-enter space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Experimentos Fase I · Métricas Azure ML
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Comparativa de modelos, matriz de confusión y desempeño por área de los
            experimentos registrados en Azure Machine Learning.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al panel
        </Link>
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

      {loading && !data ? (
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
        </div>
      ) : data ? (
        <>
          <AzureMlEnvironmentCard entorno={data.entornoAzureMl} />
          <ClassificationSection clasificacion={data.clasificacion} />
          <RegressionSection regresion={data.regresion} />
        </>
      ) : null}

      <MethodologicalNotice />
    </div>
  );
}
