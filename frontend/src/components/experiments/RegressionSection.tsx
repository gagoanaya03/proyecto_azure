import { Award, CheckCircle2, Clock, Database } from 'lucide-react';
import { formatHours } from '@/lib/formatters';
import { ExperimentsSummary } from '@/types/domain';

interface RegressionSectionProps {
  regresion: ExperimentsSummary['regresion'];
}

export function RegressionSection({ regresion }: RegressionSectionProps) {
  return (
    <section
      aria-labelledby="regresion-heading"
      className="surface-card animate-card-enter stagger-3 space-y-4 rounded-2xl border border-slate-200/90 p-5"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="regresion-heading"
              className="text-base font-semibold text-slate-900"
            >
              Modelo 2 · Regresión de Esfuerzo Real (Horas)
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {regresion.experimento}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Variable objetivo:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
              {regresion.variableObjetivo}
            </code>{' '}
            · Modelo registrado:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
              {regresion.modeloRegistrado}
            </code>
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800">
          <Award className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
          <span>{regresion.modeloGanador}</span>
        </div>
      </div>

      {/* Dataset metadata cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Database className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Dataset de entrenamiento
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              <code>{regresion.dataset}</code>
            </p>
          </div>
          <span className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700 shadow-xs">
            {regresion.totalRegistros.toLocaleString('es-PE')} registros
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Rango observado de esfuerzo real
            </p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
              {formatHours(regresion.rangoObservadoHoras.minimo)} –{' '}
              {formatHours(regresion.rangoObservadoHoras.maximo)}
            </p>
          </div>
          <span className="text-xs text-slate-500">Escala continua</span>
        </div>
      </div>

      {/* Comparative regression models table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3">Modelo</th>
              <th scope="col" className="px-4 py-3">Categoría</th>
              <th scope="col" className="px-3 py-3 text-right">MAE (h)</th>
              <th scope="col" className="px-3 py-3 text-right">RMSE (h)</th>
              <th scope="col" className="px-3 py-3 text-right">R²</th>
              <th scope="col" className="px-4 py-3">Observación técnica</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {regresion.comparativaModelos.map((row) => {
              const isWinner = row.tipo.includes('Seleccionado');
              return (
                <tr
                  key={row.modelo}
                  className={isWinner ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <div className="flex items-center gap-1.5">
                      {isWinner && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-indigo-600"
                          aria-hidden="true"
                        />
                      )}
                      <span>{row.modelo}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isWinner
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {row.tipo}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                    {row.mae.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-800">
                    {row.rmse.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-indigo-700">
                    {row.r2.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-xs leading-relaxed text-slate-600">
                    {row.observacion}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Per-area performance */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Comportamiento del modelo ganador por área operativa (Conjunto de Prueba)
        </h3>
        <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {regresion.comportamientoPorArea.map((areaRow) => (
            <div
              key={areaRow.area}
              className="card-interactive rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {areaRow.area}
                </p>
                <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 shadow-xs">
                  n = {areaRow.registrosPrueba}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-white px-2 py-1.5 shadow-xs">
                  <dt className="text-[10px] font-medium uppercase text-slate-500">
                    MAE
                  </dt>
                  <dd className="text-xs font-bold tabular-nums text-slate-900">
                    {areaRow.maeHoras.toFixed(2)} h
                  </dd>
                </div>
                <div className="rounded bg-white px-2 py-1.5 shadow-xs">
                  <dt className="text-[10px] font-medium uppercase text-slate-500">
                    RMSE
                  </dt>
                  <dd className="text-xs font-bold tabular-nums text-slate-900">
                    {areaRow.rmseHoras.toFixed(2)} h
                  </dd>
                </div>
                <div className="rounded bg-white px-2 py-1.5 shadow-xs">
                  <dt className="text-[10px] font-medium uppercase text-slate-500">
                    R²
                  </dt>
                  <dd className="text-xs font-bold tabular-nums text-indigo-700">
                    {areaRow.r2.toFixed(2)}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
