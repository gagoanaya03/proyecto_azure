'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Bot, Clock, Github, GraduationCap, Users, X } from 'lucide-react';
import { PracticanteSummary } from '@/types/domain';

interface TeamRosterPanelProps {
  open: boolean;
  title: string;
  practicantes: PracticanteSummary[];
  onClose: () => void;
  onAskCopilot: (practicante: PracticanteSummary) => void;
}

function getInitials(name: string): string {
  const clean = name.replace(/\(Simulado\)/gi, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'JS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getDailyAvailability(ciclo: string): string {
  if (ciclo.includes('4')) return '4 h/día';
  if (ciclo.includes('5')) return '5–6 h/día';
  return '6 h/día';
}

export function TeamRosterPanel({
  open,
  title,
  practicantes,
  onClose,
  onAskCopilot,
}: TeamRosterPanelProps) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Directorio de practicantes: ${title}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-drawer-enter flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        {/* Cabecera fija del Drawer */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1E3A8A] text-white shadow-xs">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">
                {title}{' '}
                <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                  {practicantes.length}
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Fichas de integrantes SENATI · Haz clic en «Pedir recomendación»
                para consultar su carga en el Copiloto.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar directorio de equipo"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Grid desplazable interno (sin afectar scroll del chat) */}
        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#F8FAFC] p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {practicantes.map((pr) => {
              const cleanName = pr.nombre.replace(/\s*\(Simulado\)/gi, '');
              const isSimulado = /\(Simulado\)/i.test(pr.nombre);
              const disponibilidad = getDailyAvailability(pr.cicloAcademico);

              return (
                <article
                  key={pr.id}
                  className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E3A8A] text-xs font-bold text-white">
                        {getInitials(pr.nombre)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {cleanName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                            {pr.codigo}
                          </span>
                          {isSimulado && (
                            <span className="text-[10px] text-slate-400">
                              Simulado
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <dl className="mt-3 space-y-1.5 text-xs text-slate-600">
                      {pr.githubUser && (
                        <div className="flex items-center gap-2">
                          <Github
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span className="truncate font-mono text-slate-700">
                            {pr.githubUser}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <GraduationCap
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {pr.cicloAcademico} · {pr.area?.nombre ?? 'EFP'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                        <span>Jornada: {disponibilidad}</span>
                      </div>
                    </dl>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAskCopilot(pr)}
                    className="btn-tactile mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                  >
                    <Bot className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    Pedir recomendación
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
