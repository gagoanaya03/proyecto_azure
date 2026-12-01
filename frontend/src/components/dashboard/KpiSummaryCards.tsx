import { AlertTriangle, CheckCircle2, Clock, Layers, TrendingUp } from 'lucide-react';
import { formatHours } from '@/lib/formatters';
import { DashboardKpis } from '@/types/domain';

interface KpiSummaryCardsProps {
  kpis: DashboardKpis;
}

export function KpiSummaryCards({ kpis }: KpiSummaryCardsProps) {
  const riskRatio =
    kpis.totalActividades > 0
      ? Math.round((kpis.actividadesAltoRiesgo / kpis.totalActividades) * 100)
      : 0;
  const effortDelta = Number(
    (kpis.promedioEsfuerzoPredicho - kpis.promedioEsfuerzoEstimado).toFixed(1),
  );

  return (
    <section
      aria-label="Resumen operativo"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <article className="card-interactive animate-card-enter stagger-1 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500">
            Total de actividades
          </p>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
          {kpis.totalActividades}
        </p>
        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#065F46]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {kpis.actividadesEnPlazo} en plazo saludable
        </p>
      </article>

      <article className="card-interactive animate-card-enter stagger-2 rounded-2xl border border-[#FECACA] bg-white p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-[#991B1B]">
            Necesitan atención hoy
          </p>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#991B1B]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-[#991B1B]">
          {kpis.actividadesAltoRiesgo}
        </p>
        <p className="mt-1.5 text-xs text-slate-600">
          <strong className="font-semibold text-[#991B1B]">{riskRatio} %</strong>{' '}
          con riesgo de no llegar al plazo
        </p>
      </article>

      <article className="card-interactive animate-card-enter stagger-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500">
            Estimación inicial
          </p>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
          {formatHours(kpis.promedioEsfuerzoEstimado)}
        </p>
        <p className="mt-1.5 text-xs text-slate-500">
          Promedio calculado al asignar
        </p>
      </article>

      <article className="card-interactive animate-card-enter stagger-4 rounded-2xl border border-blue-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-[#1E3A8A]">
            Tiempo real estimado (IA)
          </p>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-[#1E3A8A]">
          {formatHours(kpis.promedioEsfuerzoPredicho)}
        </p>
        <p className="mt-1.5 text-xs text-slate-600">
          Diferencia promedio:{' '}
          <span className="font-semibold tabular-nums text-slate-900">
            {effortDelta >= 0 ? `+${effortDelta} h` : `${effortDelta} h`}
          </span>
        </p>
      </article>
    </section>
  );
}
