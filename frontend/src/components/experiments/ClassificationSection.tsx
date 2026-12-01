import { Award, CheckCircle2, Database, Target } from 'lucide-react';
import { ExperimentsSummary } from '@/types/domain';

interface ClassificationSectionProps {
  clasificacion: ExperimentsSummary['clasificacion'];
}

function formatMetric(value: number): string {
  return value.toFixed(2);
}

export function ClassificationSection({
  clasificacion,
}: ClassificationSectionProps) {
  const { distribucionClases, matrizConfusionPrueba } = clasificacion;
  const pctCumple = Math.round(
    (distribucionClases.cumplePlazo0 / clasificacion.totalRegistros) * 100,
  );
  const pctIncumple = 100 - pctCumple;

  return (
    <section
      aria-labelledby="clasificacion-heading"
      className="surface-card animate-card-enter stagger-2 space-y-4 rounded-2xl border border-slate-200/90 p-5"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="clasificacion-heading"
              className="text-base font-semibold text-slate-900"
            >
              Modelo 1 · Clasificación Binaria de Riesgo de Incumplimiento
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {clasificacion.experimento}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Variable objetivo:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
              {clasificacion.variableObjetivo}
            </code>{' '}
            · Modelo registrado:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
              {clasificacion.modeloRegistrado}
            </code>
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800">
          <Award className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
          <span>{clasificacion.modeloGanador}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Dataset & class balance */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <Database className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Dataset y Balance de Clases
            </h3>
            <span className="text-xs font-semibold tabular-nums text-slate-700">
              {clasificacion.totalRegistros.toLocaleString('es-PE')} registros
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Archivo fuente: <code>{clasificacion.dataset}</code>
          </p>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="flex justify-between text-xs text-slate-700">
                <span>Clase 0 · En plazo</span>
                <span className="font-semibold tabular-nums">
                  {distribucionClases.cumplePlazo0} ({pctCumple}%)
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="bar-fill-animate h-full rounded-full bg-emerald-500"
                  style={{ width: `${pctCumple}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-700">
                <span>Clase 1 · Incumple plazo</span>
                <span className="font-semibold tabular-nums">
                  {distribucionClases.incumplePlazo1} ({pctIncumple}%)
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="bar-fill-animate h-full rounded-full bg-rose-500"
                  style={{ width: `${pctIncumple}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Confusion Matrix */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <Target className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Matriz de Confusión (Conjunto de Prueba)
            </h3>
            <span className="text-xs font-semibold tabular-nums text-slate-700">
              n = {matrizConfusionPrueba.conjuntoPruebaTotal}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
              <p className="text-[11px] font-medium text-emerald-800">
                Verdaderos Negativos (VN)
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-emerald-900">
                {matrizConfusionPrueba.verdaderosNegativos}
              </p>
              <p className="text-[11px] text-emerald-700">Real 0 · Pred 0</p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5">
              <p className="text-[11px] font-medium text-amber-800">
                Falsos Positivos (FP)
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-900">
                {matrizConfusionPrueba.falsosPositivos}
              </p>
              <p className="text-[11px] text-amber-700">Real 0 · Pred 1</p>
            </div>

            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5">
              <p className="text-[11px] font-medium text-rose-800">
                Falsos Negativos (FN)
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-rose-900">
                {matrizConfusionPrueba.falsosNegativos}
              </p>
              <p className="text-[11px] text-rose-700">Real 1 · Pred 0</p>
            </div>

            <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-2.5">
              <p className="text-[11px] font-medium text-indigo-800">
                Verdaderos Positivos (VP)
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-indigo-900">
                {matrizConfusionPrueba.verdaderosPositivos}
              </p>
              <p className="text-[11px] text-indigo-700">Real 1 · Pred 1</p>
            </div>
          </div>
        </div>
      </div>

      {/* Comparative models table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3">Modelo</th>
              <th scope="col" className="px-4 py-3">Categoría</th>
              <th scope="col" className="px-3 py-3 text-right">Precision</th>
              <th scope="col" className="px-3 py-3 text-right">Recall</th>
              <th scope="col" className="px-3 py-3 text-right">F1-Score</th>
              <th scope="col" className="px-3 py-3 text-right">ROC-AUC</th>
              <th scope="col" className="px-3 py-3 text-right">Accuracy</th>
              <th scope="col" className="px-4 py-3">Observación técnica</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {clasificacion.comparativaModelos.map((row) => {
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
                  <td className="px-3 py-3 text-right tabular-nums text-slate-800">
                    {formatMetric(row.precision)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-800">
                    {formatMetric(row.recall)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                    {formatMetric(row.f1Score)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-indigo-700">
                    {formatMetric(row.rocAuc)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-800">
                    {formatMetric(row.accuracy)}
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
    </section>
  );
}
