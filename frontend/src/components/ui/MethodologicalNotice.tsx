import { Info } from 'lucide-react';

interface MethodologicalNoticeProps {
  compact?: boolean;
}

export function MethodologicalNotice({ compact = false }: MethodologicalNoticeProps) {
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 ${
        compact ? 'p-3 text-xs' : 'p-4 text-sm'
      } text-slate-700`}
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
        aria-hidden="true"
      />
      <p className="leading-relaxed">
        <strong className="font-semibold text-slate-900">
          Aviso de transparencia metodológica:
        </strong>{' '}
        Las predicciones de clasificación y regresión son estimaciones estadísticas
        generadas a partir de datos sintéticos reproducibles de entrenamiento. No
        constituyen certeza absoluta ni evalúan el desempeño personal de los
        practicantes; la decisión final de replanificación corresponde al jefe de
        área.
      </p>
    </div>
  );
}
