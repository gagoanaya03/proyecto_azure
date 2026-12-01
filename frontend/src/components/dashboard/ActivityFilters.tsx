import { RotateCcw, Search } from 'lucide-react';
import { DashboardFilterState } from './useDashboard';

interface ActivityFiltersProps {
  filters: DashboardFilterState;
  onChange: (next: DashboardFilterState) => void;
  onReset: () => void;
}

const RISK_TABS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todas' },
  { value: '1', label: 'En riesgo' },
  { value: '0', label: 'En plazo' },
];

export function ActivityFilters({
  filters,
  onChange,
  onReset,
}: ActivityFiltersProps) {
  const hasFilters = Boolean(
    filters.area || filters.complejidad || filters.riesgo || filters.search,
  );

  return (
    <section
      aria-label="Buscador y filtros rápidos"
      className="surface-card flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between"
    >
      {/* Buscador limpio */}
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
        <input
          id="filter-search"
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Buscar por código (ACT-101), título o tipo de tarea..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Semáforo rápido en pills */}
        <div
          role="group"
          aria-label="Filtrar por estado"
          className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
        >
          {RISK_TABS.map((tab) => {
            const active = filters.riesgo === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => onChange({ ...filters, riesgo: tab.value })}
                className={`btn-tactile rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Ordenar */}
        <select
          id="filter-sort"
          aria-label="Ordenar actividades"
          value={filters.sortBy}
          onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
        >
          <option value="riesgo_desc">Orden: Mayor riesgo</option>
          <option value="esfuerzo_desc">Orden: Más horas</option>
          <option value="fecha_desc">Orden: Más recientes</option>
          <option value="codigo_asc">Orden: Código (A-Z)</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Limpiar
          </button>
        )}
      </div>
    </section>
  );
}
