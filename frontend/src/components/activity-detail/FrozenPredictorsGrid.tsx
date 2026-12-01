import { formatHours } from '@/lib/formatters';
import { ActividadDetail } from '@/types/domain';

interface FrozenPredictorsGridProps {
  activity: ActividadDetail;
}

export function FrozenPredictorsGrid({ activity }: FrozenPredictorsGridProps) {
  const entries = [
    { label: '1. Área operativa', key: 'area', value: activity.area },
    {
      label: '2. Tipo de actividad',
      key: 'tipo_actividad',
      value: activity.tipo_actividad,
    },
    {
      label: '3. Complejidad',
      key: 'complejidad',
      value: activity.complejidad,
    },
    {
      label: '4. Esfuerzo estimado',
      key: 'esfuerzo_estimado_horas',
      value: formatHours(activity.esfuerzo_estimado_horas),
    },
    {
      label: '5. Plazo laborable',
      key: 'plazo_horas',
      value: formatHours(activity.plazo_horas),
    },
    {
      label: '6. Carga simultánea',
      key: 'carga_trabajo_horas',
      value: formatHours(activity.carga_trabajo_horas),
    },
    {
      label: '7. Disponibilidad diaria',
      key: 'disponibilidad_horas_dia',
      value: `${activity.disponibilidad_horas_dia} h/día`,
    },
    {
      label: '8. Dependencias pendientes',
      key: 'dependencias_pendientes',
      value: String(activity.dependencias_pendientes),
    },
  ];

  return (
    <section
      aria-labelledby="frozen-predictors-title"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="frozen-predictors-title"
            className="text-base font-semibold text-slate-900"
          >
            8 Predictores Congelados al Instante de Asignación
          </h2>
          <p className="text-xs text-slate-500">
            Atributos exactos enviados a ambos modelos sin fuga de información
            futura.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {entries.map((entry) => (
          <div
            key={entry.key}
            className="rounded-lg border border-slate-100 bg-slate-50 p-3"
          >
            <dt className="text-xs font-medium text-slate-500">{entry.label}</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {entry.value}
            </dd>
            <p className="mt-0.5 font-mono text-[10px] text-slate-400">
              {entry.key}
            </p>
          </div>
        ))}
      </dl>
    </section>
  );
}
