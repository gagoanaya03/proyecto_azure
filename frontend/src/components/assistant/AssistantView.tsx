'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  RotateCcw,
  Search,
  Send,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { AreaOperativa, PracticanteSummary } from '@/types/domain';
import { ChatMessageList } from './ChatMessageList';
import { SuggestedChips } from './SuggestedChips';
import { TeamRosterPanel } from './TeamRosterPanel';
import { useAssistantChat } from './useAssistantChat';

interface AssistantViewProps {
  initialActivityCode?: string;
}

const AREA_ORDER: AreaOperativa[] = [
  'Desarrollo',
  'Diseño gráfico',
  'UI/UX',
  'Análisis y calidad',
];

export function AssistantView({ initialActivityCode }: AssistantViewProps) {
  const {
    sessionId,
    focus,
    clearFocus,
    messages,
    input,
    setInput,
    sending,
    error,
    lastOrigin,
    sendMessage,
    resetConversation,
  } = useAssistantChat(initialActivityCode);

  const [practicantes, setPracticantes] = useState<PracticanteSummary[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [selectedSenatiId, setSelectedSenatiId] = useState<string>('');
  const [showRoster, setShowRoster] = useState(false);

  useEffect(() => {
    let active = true;
    void apiClient
      .getCatalogs()
      .then((res) => {
        if (active) setPracticantes(res.practicantes);
      })
      .catch(() => {
        // Silencioso: el chat sigue funcionando aunque no cargue el catálogo
      });
    return () => {
      active = false;
    };
  }, []);

  const areaCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const pr of practicantes) {
      const areaName = pr.area?.nombre ?? '';
      map.set(areaName, (map.get(areaName) ?? 0) + 1);
    }
    return map;
  }, [practicantes]);

  const filteredPracticantes = useMemo(() => {
    if (!selectedArea) return practicantes;
    return practicantes.filter((p) => p.area?.nombre === selectedArea);
  }, [practicantes, selectedArea]);

  const handleAreaChange = (nextArea: string) => {
    setSelectedArea(nextArea);
    setSelectedSenatiId('');
  };

  const rosterPracticantes = useMemo(() => {
    if (selectedSenatiId) {
      return filteredPracticantes.filter((p) => p.codigo === selectedSenatiId);
    }
    return filteredPracticantes;
  }, [filteredPracticantes, selectedSenatiId]);

  const rosterTitle = selectedSenatiId
    ? `Ficha del ID SENATI ${selectedSenatiId}`
    : selectedArea
      ? `Integrantes de ${selectedArea}`
      : 'Equipo completo SENATI';

  const handleQuickConsult = () => {
    setShowRoster(true);
  };

  const handleAskAboutPracticante = (pr: PracticanteSummary) => {
    setShowRoster(false);
    if (pr.area?.nombre) {
      setSelectedArea(pr.area.nombre);
    }
    setSelectedSenatiId(pr.codigo);
    void sendMessage(
      `Revisa la ficha y carga del ID SENATI ${pr.codigo} (${pr.githubUser || pr.nombre}) y dime qué me recomiendas hacer.`,
    );
  };

  const focusPillLabel = focus.focusedActivityCode
    ? { prefix: 'Actividad en foco:', value: focus.focusedActivityCode }
    : focus.focusedInternId
      ? { prefix: 'Practicante en foco:', value: focus.focusedInternId }
      : focus.focusedArea
        ? { prefix: 'Área en foco:', value: focus.focusedArea }
        : null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const isFoundryLive = lastOrigin === 'MICROSOFT_FOUNDRY';

  return (
    <div className="animate-page-enter flex h-[calc(100vh-4.5rem)] min-h-[600px] flex-col gap-3.5">
      {/* Cabecera Ejecutiva */}
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Copiloto de Planificación Preventiva
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            J&amp;S Periféricos S.A.C. · Gestión de carga, plazos y equipos SENATI (
            {practicantes.length || 16} practicantes)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                isFoundryLive ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
              aria-hidden="true"
            />
            {isFoundryLive
              ? 'Microsoft Foundry · asistente-jys'
              : 'Respaldo Local PostgreSQL'}
          </span>

          {sessionId && (
            <span
              title={`Sesión persistente: ${sessionId}`}
              className="rounded-full bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] font-medium text-slate-600"
            >
              {sessionId.slice(0, 13)}
            </span>
          )}

          <button
            type="button"
            onClick={resetConversation}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Nueva conversación
          </button>
        </div>
      </header>

      {/* Barra de Filtro Rápido (Command Bar) */}
      <section
        aria-label="Filtro rápido por área e ID SENATI"
        className="surface-card rounded-xl border border-slate-200 bg-white p-3"
      >
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label
              htmlFor="copilot-area-select"
              className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase"
            >
              Área operativa
            </label>
            <select
              id="copilot-area-select"
              value={selectedArea}
              onChange={(e) => handleAreaChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 transition-colors focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
            >
              <option value="">
                Todas las áreas ({practicantes.length || 16})
              </option>
              {AREA_ORDER.map((area) => (
                <option key={area} value={area}>
                  {area} ({areaCounts.get(area) ?? 4})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6">
            <label
              htmlFor="copilot-intern-select"
              className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase"
            >
              Practicante (ID SENATI · GitHub)
            </label>
            <select
              id="copilot-intern-select"
              value={selectedSenatiId}
              onChange={(e) => setSelectedSenatiId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 transition-colors focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
            >
              <option value="">
                Todos los integrantes ({filteredPracticantes.length})
              </option>
              {filteredPracticantes.map((pr) => (
                <option key={pr.id} value={pr.codigo}>
                  {pr.codigo} · {pr.nombre}{' '}
                  {pr.githubUser ? `(${pr.githubUser})` : ''} · {pr.cicloAcademico}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              disabled={sending}
              onClick={handleQuickConsult}
              className="btn-tactile inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {selectedSenatiId ? (
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Ver equipo / ficha
            </button>
          </div>
        </div>

        {focusPillLabel && (
          <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-medium text-blue-800">
              <Tag className="h-3 w-3" aria-hidden="true" />
              {focusPillLabel.prefix}{' '}
              <strong className="font-mono">{focusPillLabel.value}</strong>
              <button
                type="button"
                onClick={() => void clearFocus()}
                aria-label="Quitar foco activo"
                className="ml-0.5 rounded-full p-0.5 hover:bg-blue-100"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          </div>
        )}
      </section>

      <TeamRosterPanel
        open={showRoster}
        title={rosterTitle}
        practicantes={rosterPracticantes}
        onClose={() => setShowRoster(false)}
        onAskCopilot={handleAskAboutPracticante}
      />

      {error && (
        <div
          role="alert"
          className="animate-message-enter rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Área de Conversación + Input Dock */}
      <div className="surface-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <ChatMessageList
          messages={messages}
          sending={sending}
          onSelectScenario={(prompt) => void sendMessage(prompt)}
        />

        <div className="border-t border-slate-100 bg-slate-50/70 px-4 pt-3 pb-3.5">
          <div className="mx-auto max-w-4xl space-y-2.5">
            <SuggestedChips
              disabled={sending}
              onSelect={(prompt) => void sendMessage(prompt)}
            />

            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 pl-4 shadow-xs transition-all focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-500/20"
            >
              <label htmlFor="chat-input" className="sr-only">
                Escribe un ID SENATI, un área o una consulta operativa
              </label>
              <input
                id="chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                placeholder="Ej. Tengo una tarea de 10 h en UI/UX, ¿a quién se la asigno? o consulta ACT-101..."
                className="flex-1 bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    Analizando...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Enviar
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
