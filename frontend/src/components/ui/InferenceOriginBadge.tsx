import { Cloud, Cpu } from 'lucide-react';
import { OrigenAsistente, OrigenInferencia } from '@/types/domain';

interface InferenceOriginBadgeProps {
  origen: OrigenInferencia | OrigenAsistente | string;
}

export function InferenceOriginBadge({ origen }: InferenceOriginBadgeProps) {
  const isCloud =
    origen === 'AZURE_ML_ENDPOINT' || origen === 'MICROSOFT_FOUNDRY';

  const label =
    origen === 'AZURE_ML_ENDPOINT'
      ? 'Endpoint Azure ML en tiempo real activo'
      : origen === 'MICROSOFT_FOUNDRY'
        ? 'Microsoft Foundry activo (asistente-jys)'
        : origen === 'LOCAL_ASSISTANT_FALLBACK'
          ? 'Respaldo local fundamentado en PostgreSQL'
          : 'Inferencia mediante artefacto local';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
        isCloud
          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      }`}
    >
      {isCloud ? (
        <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}
