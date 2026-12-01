'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Bot,
  ExternalLink,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { apiClient, ApiRequestError } from '@/lib/api-client';
import { formatHours } from '@/lib/formatters';
import { ActividadItem } from '@/types/domain';

interface ActivityCopilotDrawerProps {
  activity: ActividadItem | null;
  onClose: () => void;
}

interface DrawerMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

function renderInline(text: string) {
  const parts = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|\bACT-\d+\b|\b\d{7}\b|@[a-zA-Z0-9_-]+)/g,
  );
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (
      /^ACT-\d+$/.test(part) ||
      /^\d{7}$/.test(part) ||
      /^@[a-zA-Z0-9_-]+$/.test(part)
    ) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800"
        >
          {part}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderReplyCard(content: string) {
  const lines = content.split('\n');
  const recIdx = lines.findIndex((l) =>
    /qu[ée] te recomiendo hacer ahora/i.test(l),
  );
  const mainLines = recIdx >= 0 ? lines.slice(0, recIdx) : lines;
  const recLines = recIdx >= 0 ? lines.slice(recIdx + 1) : [];

  const renderBlock = (arr: string[]) =>
    arr.map((line, i) => {
      const t = line.trim();
      if (!t) return <div key={i} className="h-1" />;
      if (t.startsWith('_') && t.endsWith('_')) {
        return (
          <p key={i} className="pt-1 text-[11px] text-slate-400 italic">
            {t.slice(1, -1)}
          </p>
        );
      }
      if (t.startsWith('- ')) {
        return (
          <div key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
            <div>{renderInline(t.slice(2))}</div>
          </div>
        );
      }
      return (
        <p key={i} className="text-xs leading-relaxed text-slate-700">
          {renderInline(t)}
        </p>
      );
    });

  return (
    <div className="space-y-2">
      <div className="space-y-1">{renderBlock(mainLines)}</div>
      {recIdx >= 0 && (
        <div className="rounded-r-lg border-l-4 border-blue-600 bg-slate-50 p-3">
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-blue-900 uppercase">
            Qué te recomiendo hacer ahora
          </p>
          <div className="space-y-1">{renderBlock(recLines)}</div>
        </div>
      )}
    </div>
  );
}

export function ActivityCopilotDrawer({
  activity,
  onClose,
}: ActivityCopilotDrawerProps) {
  const [messages, setMessages] = useState<DrawerMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerSessionId, setDrawerSessionId] = useState<string>('');
  const [prevRespId, setPrevRespId] = useState<string | undefined>(undefined);

  // Bloquear scroll del fondo y cerrar con Escape mientras el Drawer está abierto
  useEffect(() => {
    if (!activity) return;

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
  }, [activity, onClose]);

  // Auto-dispara el diagnóstico cuantitativo al abrir una actividad
  useEffect(() => {
    if (!activity) return;
    let cancelled = false;
    const freshSession = `drawer_${activity.codigo.toLowerCase()}_${Date.now().toString(36)}`;
    setDrawerSessionId(freshSession);
    setPrevRespId(undefined);
    setMessages([]);
    setInput('');
    setError(null);
    setLoading(true);

    void apiClient
      .sendChatMessage({
        message: `Analiza ${activity.codigo}: ¿cuántas horas reales tomará, cuál es el déficit y qué debo ajustar primero para salvar la entrega?`,
        session_id: freshSession,
        actividadId: activity.codigo,
        agentType: 'planificacion',
      })
      .then((res) => {
        if (cancelled) return;
        setPrevRespId(res.response_id);
        setMessages([
          {
            id: res.response_id,
            role: 'assistant',
            content: res.reply,
          },
        ]);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiRequestError
            ? err.message
            : 'No se pudo obtener el diagnóstico del Copiloto.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activity]);

  if (!activity || typeof document === 'undefined') return null;

  const pred = activity.ultimaPrediccion;
  const isHighRisk = pred?.incumple_plazo === 1;
  const probPct = pred ? Math.round(pred.probabilidad_incumplimiento * 100) : null;

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: text },
    ]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await apiClient.sendChatMessage({
        message: text,
        session_id: drawerSessionId,
        previous_response_id: prevRespId,
        actividadId: activity.codigo,
        agentType: 'planificacion',
      });
      setPrevRespId(res.response_id);
      setMessages((prev) => [
        ...prev,
        { id: res.response_id, role: 'assistant', content: res.reply },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'No se pudo procesar tu consulta.',
      );
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Copiloto IA para ${activity.codigo}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-drawer-enter flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        {/* Cabecera del Drawer */}
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#1E3A8A] text-white">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {activity.codigo}
                </span>
                {pred && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      isHighRisk
                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                        : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                    }`}
                  >
                    {isHighRisk
                      ? `No alcanza (${probPct}%)`
                      : `En plazo (${probPct}%)`}
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 truncate text-sm font-semibold text-slate-900">
                {activity.titulo}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {activity.area} · ID SENATI{' '}
                <span className="font-mono text-slate-700">
                  {activity.practicante.codigo}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel del Copiloto"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Mini-resumen de 3 métricas */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
              <p className="text-[10px] font-semibold text-slate-500 uppercase">
                Plazo
              </p>
              <p className="text-sm font-bold tabular-nums text-slate-900">
                {formatHours(activity.plazo_horas)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
              <p className="text-[10px] font-semibold text-slate-500 uppercase">
                Estimado IA
              </p>
              <p
                className={`text-sm font-bold tabular-nums ${
                  pred && pred.esfuerzo_predicho_horas > activity.plazo_horas
                    ? 'text-[#991B1B]'
                    : 'text-[#1E3A8A]'
                }`}
              >
                {pred ? formatHours(pred.esfuerzo_predicho_horas) : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
              <p className="text-[10px] font-semibold text-slate-500 uppercase">
                Bloqueos
              </p>
              <p className="text-sm font-bold tabular-nums text-slate-900">
                {activity.dependencias_pendientes}
              </p>
            </div>
          </div>
        </div>

        {/* Conversación contextual automática */}
        <div className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-[#F8FAFC] p-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`animate-message-enter flex ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.role === 'user' ? (
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1E3A8A] px-3.5 py-2.5 text-xs text-white">
                  {m.content}
                </div>
              ) : (
                <div className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  {renderReplyCard(m.content)}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              Calculando diagnóstico preventivo para {activity.codigo}...
            </div>
          )}
        </div>

        {/* Input de seguimiento + enlace pantalla completa */}
        <div className="border-t border-slate-200 bg-white p-3.5">
          <form
            onSubmit={handleFollowUp}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-1 pl-3 focus-within:border-blue-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder={`Pregunta algo más sobre ${activity.codigo}...`}
              className="flex-1 bg-transparent py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-tactile inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Send className="h-3 w-3" aria-hidden="true" />
              Enviar
            </button>
          </form>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>Solo lectura · No modifica la base de datos</span>
            <Link
              href={`/asistente?actividadId=${encodeURIComponent(activity.codigo)}`}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
            >
              Abrir en Copiloto completo
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
