'use client';

import Link from 'next/link';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { MethodologicalNotice } from '@/components/ui/MethodologicalNotice';
import { PredictorsSection } from './PredictorsSection';
import { useActivityForm } from './useActivityForm';

export function ActivityFormView() {
  const {
    catalogs,
    loadingCatalogs,
    form,
    setForm,
    tiposDisponibles,
    handleAreaChange,
    handleSubmit,
    submitting,
    error,
  } = useActivityForm();

  return (
    <div className="animate-page-enter space-y-6">
      <header className="flex flex-col gap-2">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver al Panel Operativo
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Registro y Evaluación Predictiva de Actividad
        </h1>
        <p className="text-sm text-slate-600">
          Registra una nueva actividad con los 8 predictores congelados al instante
          de asignación para ejecutar inferencia dual (Clasificación + Regresión).
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {loadingCatalogs || !catalogs ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Cargando catálogos de áreas, proyectos y practicantes...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <section
            aria-labelledby="context-heading"
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2
              id="context-heading"
              className="text-base font-semibold text-slate-900"
            >
              1. Identificación contextual
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-3">
                <label
                  htmlFor="field-titulo"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Título descriptivo de la actividad
                </label>
                <input
                  id="field-titulo"
                  type="text"
                  required
                  maxLength={180}
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ej. Diseñar prototipo interactivo de inicio de sesión"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="field-proyecto"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Proyecto asociado
                </label>
                <select
                  id="field-proyecto"
                  value={form.proyectoId}
                  onChange={(e) =>
                    setForm({ ...form, proyectoId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                >
                  {catalogs.proyectos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} — {p.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="field-practicante"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Practicante asignado (ID SENATI · GitHub)
                </label>
                <select
                  id="field-practicante"
                  value={form.practicanteId}
                  onChange={(e) =>
                    setForm({ ...form, practicanteId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                >
                  {catalogs.practicantes.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.codigo} — {pr.nombre} ({pr.cicloAcademico})
                      {pr.githubUser ? ` · ${pr.githubUser}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <PredictorsSection
            form={form}
            areas={catalogs.dominio.areas}
            complejidades={catalogs.dominio.complejidades}
            tiposDisponibles={tiposDisponibles}
            onAreaChange={handleAreaChange}
            onChange={setForm}
          />

          <MethodologicalNotice compact />

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <Link
              href="/"
              className="btn-tactile rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Ejecutando inferencia dual...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Registrar y calcular predicciones
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
