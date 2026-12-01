import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { formatPercent } from '@/lib/formatters';

interface RiskBadgeProps {
  incumplePlazo: number | null | undefined;
  probabilidad?: number | null;
  showProbability?: boolean;
}

export function RiskBadge({
  incumplePlazo,
  probabilidad,
  showProbability = true,
}: RiskBadgeProps) {
  if (incumplePlazo === null || incumplePlazo === undefined) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Sin predicción
      </span>
    );
  }

  if (incumplePlazo === 1) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Riesgo de Incumplimiento</span>
        {showProbability && typeof probabilidad === 'number' && (
          <span className="font-mono text-[11px] text-rose-600">
            ({formatPercent(probabilidad)})
          </span>
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Cumplimiento Esperado</span>
      {showProbability && typeof probabilidad === 'number' && (
        <span className="font-mono text-[11px] text-emerald-600">
          ({formatPercent(probabilidad)})
        </span>
      )}
    </span>
  );
}
