import Link from 'next/link';
import { ArrowRight, Bot } from 'lucide-react';
import { formatHours } from '@/lib/formatters';
import { ActividadItem } from '@/types/domain';

interface ActivitiesTableProps {
  items: ActividadItem[];
  onOpenCopilot: (activity: ActividadItem) => void;
}

export function ActivitiesTable({ items, onOpenCopilot }: ActivitiesTableProps) {
  return (
    <div className="surface-card overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/90 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-5 py-3.5">
                Actividad y responsable
              </th>
              <th scope="col" className="px-4 py-3.5">
                Plazo vs. estimado IA
              </th>
              <th scope="col" className="px-4 py-3.5">
                Estado del plazo
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {items.map((item) => {
              const pred = item.ultimaPrediccion;
              const isHighRisk = pred?.incumple_plazo === 1;
              const probPct = pred
                ? Math.round(pred.probabilidad_incumplimiento * 100)
                : null;
              const predHours = pred?.esfuerzo_predicho_horas ?? null;
              const gapHours =
                predHours !== null
                  ? Number((predHours - item.plazo_horas).toFixed(1))
                  : 0;
              const exceedsDeadline = gapHours > 0;

              return (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-slate-50/80"
                >
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                        {item.codigo}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {item.titulo}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {item.area}
                      </span>
                      <span>·</span>
                      <span className="font-mono text-slate-700">
                        {item.practicante.codigo}
                      </span>
                      {item.practicante.githubUser && (
                        <span className="font-mono text-slate-500">
                          {item.practicante.githubUser}
                        </span>
                      )}
                      {item.dependencias_pendientes > 0 && (
                        <>
                          <span>·</span>
                          <span className="font-medium text-amber-700">
                            {item.dependencias_pendientes} bloqueo(s)
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">
                        Plazo{' '}
                        <strong className="font-semibold tabular-nums text-slate-800">
                          {formatHours(item.plazo_horas)}
                        </strong>
                      </span>
                      <span className="text-slate-300">/</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          exceedsDeadline ? 'text-[#991B1B]' : 'text-[#1E3A8A]'
                        }`}
                      >
                        IA {predHours !== null ? formatHours(predHours) : '—'}
                      </span>
                    </div>
                    <div className="mt-1">
                      {exceedsDeadline ? (
                        <span className="inline-flex rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#991B1B]">
                          Faltan +{gapHours} h
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          Dentro del margen disponible
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-4 whitespace-nowrap">
                    {pred ? (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          isHighRisk
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                            : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isHighRisk ? 'bg-rose-600' : 'bg-emerald-600'
                          }`}
                          aria-hidden="true"
                        />
                        {isHighRisk
                          ? `No alcanza (${probPct}%)`
                          : `En plazo (${probPct}%)`}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Sin evaluar</span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCopilot(item)}
                        title={`Analizar ${item.codigo} con Copiloto IA`}
                        className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                      >
                        <Bot
                          className="h-3.5 w-3.5 text-[#2563EB]"
                          aria-hidden="true"
                        />
                        Copiloto
                      </button>
                      <Link
                        href={`/actividades/${encodeURIComponent(item.codigo)}`}
                        className="btn-tactile inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Ver detalle
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
