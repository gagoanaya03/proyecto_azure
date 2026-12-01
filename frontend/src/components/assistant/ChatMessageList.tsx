import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Database,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import { ChatBubble } from './useAssistantChat';

interface ChatMessageListProps {
  messages: ChatBubble[];
  sending: boolean;
  onSelectScenario: (prompt: string) => void;
}

function renderInlineTokens(text: string) {
  // Estiliza negritas, códigos inline, IDs SENATI (7 dígitos), códigos ACT-XXX y @handles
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
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-medium text-slate-800"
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
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-medium text-slate-800"
        >
          {part}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderAssistantContent(content: string) {
  const rawLines = content.split('\n');
  const firstNonEmptyIdx = rawLines.findIndex((l) => l.trim().length > 0);

  // Separar nota ética final (línea en cursiva _..._)
  let ethicalNote: string | null = null;
  const bodyLines: string[] = [];

  rawLines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (
      idx === rawLines.length - 1 &&
      trimmed.startsWith('_') &&
      trimmed.endsWith('_')
    ) {
      ethicalNote = trimmed.slice(1, -1);
      return;
    }
    bodyLines.push(line);
  });

  // Detectar bloque destacado "Qué te recomiendo hacer ahora:"
  const recHeaderIdx = bodyLines.findIndex((l) =>
    /qu[ée] te recomiendo hacer ahora/i.test(l),
  );

  const mainLines =
    recHeaderIdx >= 0 ? bodyLines.slice(0, recHeaderIdx) : bodyLines;
  const recLines =
    recHeaderIdx >= 0 ? bodyLines.slice(recHeaderIdx + 1) : [];

  const renderLines = (lines: string[], highlightFirst: boolean) =>
    lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-1" />;

      if (highlightFirst && idx === firstNonEmptyIdx) {
        return (
          <p
            key={idx}
            className="text-[15px] font-semibold tracking-tight text-slate-900"
          >
            {renderInlineTokens(trimmed)}
          </p>
        );
      }

      if (trimmed.startsWith('- ')) {
        return (
          <div key={idx} className="flex items-start gap-2.5 pl-0.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
            <div className="text-sm leading-relaxed text-slate-700">
              {renderInlineTokens(trimmed.slice(2))}
            </div>
          </div>
        );
      }

      return (
        <p key={idx} className="text-sm leading-relaxed text-slate-700">
          {renderInlineTokens(trimmed)}
        </p>
      );
    });

  return (
    <div className="space-y-2">
      <div className="space-y-1.5">{renderLines(mainLines, true)}</div>

      {recHeaderIdx >= 0 && (
        <div className="mt-3 rounded-r-lg border-l-4 border-blue-600 bg-slate-50 p-3.5">
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-blue-900 uppercase">
            Qué te recomiendo hacer ahora
          </p>
          <div className="space-y-1.5">{renderLines(recLines, false)}</div>
        </div>
      )}

      {ethicalNote && (
        <p className="pt-2 text-xs text-slate-400 italic">{ethicalNote}</p>
      )}
    </div>
  );
}

export function ChatMessageList({
  messages,
  sending,
  onSelectScenario,
}: ChatMessageListProps) {
  const scenarios = [
    {
      id: 'briefing',
      badge: 'Briefing diario',
      badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
      iconClass: 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
      title: 'Resumen ejecutivo: decisiones urgentes de hoy',
      description:
        'Prioriza las 3 tareas críticas del día, el área más saturada y qué bloqueos o plazos ajustar primero.',
      icon: AlertTriangle,
      prompt:
        'Dame el resumen ejecutivo de decisiones urgentes de hoy por área.',
    },
    {
      id: 'rebalance',
      badge: 'Decisión de jefatura',
      badgeClass: 'bg-blue-50 text-blue-800 border border-blue-200',
      iconClass: 'bg-blue-50 text-blue-700 border border-blue-200',
      title: '¿A quién asignar una tarea nueva o reasignar carga?',
      description:
        'Compara capacidad libre, carga actual y jornada diaria del equipo para asignar sin generar retrasos.',
      icon: Shield,
      prompt:
        'Tengo una tarea nueva de 10 h en Desarrollo, ¿a quién se la asigno sin saturar el área?',
    },
  ];

  if (messages.length === 0 && !sending) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto bg-[#F8FAFC]/60 p-6 sm:p-8">
        <div className="w-full max-w-3xl">
          <div className="text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1E3A8A] text-white shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
              ¿Qué decisión de jefatura necesitas tomar hoy?
            </h2>
            <p className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500">
              Evalúa saturación por área, decide a quién asignar tareas nuevas o
              balancea la carga de tu equipo con datos reales en tiempo real.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {scenarios.map((scenario, idx) => {
              const Icon = scenario.icon;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => onSelectScenario(scenario.prompt)}
                  className={`card-interactive btn-tactile animate-card-enter stagger-${idx + 1} group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${scenario.iconClass}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${scenario.badgeClass}`}
                    >
                      {scenario.badge}
                    </span>
                  </div>

                  <h3 className="mt-4 flex items-center justify-between gap-2 text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                    <span>{scenario.title}</span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {scenario.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className="flex-1 overflow-y-auto bg-[#F8FAFC]/60 px-4 py-6 sm:px-6"
    >
      <div className="mx-auto max-w-4xl space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`animate-message-enter flex items-start gap-3 ${
                isUser ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs ${
                  isUser
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#1E3A8A] text-white'
                }`}
              >
                {isUser ? (
                  <User className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bot className="h-4 w-4" aria-hidden="true" />
                )}
              </div>

              {isUser ? (
                <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#1E3A8A] px-4 py-3 text-sm leading-relaxed text-white shadow-xs">
                  {msg.content}
                </div>
              ) : (
                <div className="max-w-[86%] flex-1 rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-5 shadow-xs">
                  {renderAssistantContent(msg.content)}

                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                      <Database
                        className="h-3 w-3 text-slate-400"
                        aria-hidden="true"
                      />
                      {msg.toolsUsed.map((tool) => (
                        <span
                          key={tool}
                          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="animate-message-enter flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1E3A8A] text-white shadow-xs">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500 shadow-xs">
              Analizando carga, disponibilidad y riesgos en PostgreSQL...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
