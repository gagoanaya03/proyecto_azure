import { RiskBadge } from '@/components/ui/RiskBadge';
import { formatPercent } from '@/lib/formatters';
import { PrediccionRecord } from '@/types/domain';

interface ClassificationCardProps {
  prediccion: PrediccionRecord | null;
}

export function ClassificationCard({ prediccion }: ClassificationCardProps) {
  const prob = prediccion?.probabilidad_incumplimiento ?? 0;
  const pct = Math.round(prob * 100);
  const isHighRisk = prediccion?.incumple_plazo === 1;

  return (
    <section
      aria-labelledby="cls-card-title"
      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Modelo A — Clasificación Binaria (`clasificacion_jpy`)
            </p>
            <h2
              id="cls-card-title"
              className="mt-1 text-lg font-bold text-slate-900"
            >
              Riesgo de Incumplimiento de Plazo
            </h2>
          </div>
          <RiskBadge
            incumplePlazo={prediccion?.incumple_plazo}
            showProbability={false}
          />
        </div>

        <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-600">
              Probabilidad estadística estimada (`incumple_plazo = 1`)
            </span>
            <span
              className={`font-mono text-2xl font-bold ${
                isHighRisk ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {prediccion ? formatPercent(prob) : '—'}
            </span>
          </div>

          <div
            className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Probabilidad de incumplimiento"
          >
            <div
              className={`h-full rounded-full transition-all ${
                isHighRisk ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-2 flex justify-between font-mono text-[11px] text-slate-400">
            <span>0.00 (Bajo riesgo)</span>
            <span>Umbral 0.50</span>
            <span>1.00 (Alto riesgo)</span>
          </div>
        </div>
      </div>

      <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        {prediccion ? (
          <>
            Valor decimal exacto:{' '}
            <strong className="font-mono text-slate-900">
              {prob.toFixed(4)}
            </strong>{' '}
            · Clase predicha:{' '}
            <strong className="font-mono text-slate-900">
              {prediccion.incumple_plazo}
            </strong>
            . Calculado de forma independiente a la regresión sobre los 8
            predictores de asignación.
          </>
        ) : (
          'Aún no se ha ejecutado una predicción para esta actividad.'
        )}
      </p>
    </section>
  );
}
