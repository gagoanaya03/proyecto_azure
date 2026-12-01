import { DashboardKpis } from '@/types/domain';

interface AreaDistributionBarProps {
  distribucion: DashboardKpis['distribucionPorArea'];
  selectedArea: string;
  onSelectArea: (area: string) => void;
}

export function AreaDistributionBar({
  distribucion,
  selectedArea,
  onSelectArea,
}: AreaDistributionBarProps) {
  return (
    <section
      aria-label="Estado por área operativa"
      className="surface-card rounded-2xl border border-slate-200 bg-white p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Estado por área operativa
          </h2>
          <p className="text-xs text-slate-500">
            Haz clic en un área para filtrar la lista de actividades
          </p>
        </div>
        {selectedArea && (
          <button
            type="button"
            onClick={() => onSelectArea('')}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
          >
            Ver todas las áreas
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {distribucion.map((entry) => {
          const pctRisk =
            entry.total > 0
              ? Math.round((entry.altoRiesgo / entry.total) * 100)
              : 0;
          const isSelected = selectedArea === entry.area;
          const hasRisk = entry.altoRiesgo > 0;

          return (
            <button
              key={entry.area}
              type="button"
              onClick={() => onSelectArea(isSelected ? '' : entry.area)}
              className={`btn-tactile rounded-xl border p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-blue-600 ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20'
                  : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-slate-900">
                  {entry.area}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    hasRisk
                      ? 'border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                      : 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                  }`}
                >
                  {hasRisk ? `${entry.altoRiesgo} en riesgo` : 'Todo al día'}
                </span>
              </div>

              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/90">
                <div
                  className={`bar-fill-animate h-full rounded-full ${
                    hasRisk ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${hasRisk ? pctRisk : 100}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{entry.total} actividades</span>
                <span className="font-mono font-medium text-slate-600">
                  {hasRisk ? `${pctRisk}% alerta` : '0% alerta'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
