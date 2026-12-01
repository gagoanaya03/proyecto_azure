import { AlertCircle } from 'lucide-react';
import { formatHours } from '@/lib/formatters';
import { PrediccionRecord } from '@/types/domain';

interface RegressionCardProps {
  esfuerzoEstimado: number;
  plazoHoras: number;
  prediccion: PrediccionRecord | null;
}

export function RegressionCard({
  esfuerzoEstimado,
  plazoHoras,
  prediccion,
}: RegressionCardProps) {
  const predHours = prediccion?.esfuerzo_predicho_horas ?? 0;
  const maxRef = Math.max(esfuerzoEstimado, plazoHoras, predHours, 1);
  const exceedsPlazo = prediccion !== null && predHours > plazoHoras;
  const deltaEstimado = Number((predHours - esfuerzoEstimado).toFixed(1));

  const bars = [
    {
      label: 'Esfuerzo efectivo predicho (IA)',
      value: predHours,
      color: exceedsPlazo ? 'bg-rose-500' : 'bg-indigo-600',
      textColor: exceedsPlazo ? 'text-rose-700' : 'text-indigo-700',
    },
    {
      label: 'Estimación inicial del jefe',
      value: esfuerzoEstimado,
      color: 'bg-slate-400',
      textColor: 'text-slate-700',
    },
    {
      label: 'Plazo laborable disponible',
      value: plazoHoras,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-700',
    },
  ];

  return (
    <section
      aria-labelledby="reg-card-title"
      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div>
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Modelo B — Regresión (`regresion_jyp`)
        </p>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <h2
            id="reg-card-title"
            className="text-lg font-bold text-slate-900"
          >
            Esfuerzo Efectivo Estimado
          </h2>
          <span
            className={`font-mono text-2xl font-bold ${
              exceedsPlazo ? 'text-rose-700' : 'text-indigo-700'
            }`}
          >
            {prediccion ? formatHours(predHours) : '—'}
          </span>
        </div>

        <div className="mt-5 space-y-3.5">
          {bars.map((bar) => {
            const widthPct = Math.min(100, Math.round((bar.value / maxRef) * 100));
            return (
              <div key={bar.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{bar.label}</span>
                  <span className={`font-mono font-semibold ${bar.textColor}`}>
                    {formatHours(bar.value)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${bar.color}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {exceedsPlazo ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Alerta de capacidad:</strong> el esfuerzo efectivo predicho (
            {formatHours(predHours)}) supera el plazo laborable disponible (
            {formatHours(plazoHoras)}) por{' '}
            <strong>{formatHours(predHours - plazoHoras)}</strong>.
          </p>
        </div>
      ) : (
        <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Diferencia frente a la estimación inicial:{' '}
          <strong className="font-mono text-slate-900">
            {deltaEstimado >= 0 ? `+${deltaEstimado} h` : `${deltaEstimado} h`}
          </strong>
          . El esfuerzo predicho se mantiene dentro del plazo laborable disponible.
        </p>
      )}
    </section>
  );
}
