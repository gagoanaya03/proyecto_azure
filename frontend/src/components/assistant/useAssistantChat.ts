'use client';

import { useEffect, useState } from 'react';
import { apiClient, ApiRequestError } from '@/lib/api-client';
import { OrigenAsistente, SessionFocus } from '@/types/domain';

const SESSION_STORAGE_KEY = 'jys_assistant_session_id';

const EMPTY_FOCUS: SessionFocus = {
  focusedInternId: null,
  focusedActivityCode: null,
  focusedArea: null,
};

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sess_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface ChatBubble {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  origin?: OrigenAsistente;
  toolsUsed?: string[];
  responseId?: string;
}

export function useAssistantChat(initialActivityCode?: string) {
  const [focus, setFocus] = useState<SessionFocus>({
    focusedInternId: null,
    focusedActivityCode: initialActivityCode ?? null,
    focusedArea: null,
  });
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [previousResponseId, setPreviousResponseId] = useState<
    string | undefined
  >(undefined);
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastOrigin, setLastOrigin] = useState<OrigenAsistente | null>(null);

  // Hidrata la sesión persistida desde localStorage y PostgreSQL al cargar /asistente
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let storedSessionId = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!storedSessionId) {
      storedSessionId = generateSessionId();
      window.localStorage.setItem(SESSION_STORAGE_KEY, storedSessionId);
      setSessionId(storedSessionId);
      return;
    }

    setSessionId(storedSessionId);

    let cancelled = false;
    void apiClient
      .getAssistantSession(storedSessionId)
      .then((session) => {
        if (cancelled) return;
        if (session.messages.length > 0) {
          setMessages(session.messages);
          if (session.last_response_id) {
            setPreviousResponseId(session.last_response_id);
          }
          const lastAssistant = [...session.messages]
            .reverse()
            .find((m) => m.role === 'assistant');
          if (lastAssistant?.origin) {
            setLastOrigin(lastAssistant.origin);
          }
          if (!initialActivityCode && session.focus) {
            setFocus(session.focus);
          }
        }
      })
      .catch(() => {
        // Silencioso si no hay sesión previa
      });

    return () => {
      cancelled = true;
    };
  }, [initialActivityCode]);

  const clearFocus = async () => {
    setFocus({ ...EMPTY_FOCUS });
    if (sessionId) {
      try {
        await apiClient.clearAssistantFocus(sessionId);
      } catch {
        // Estado local ya limpio
      }
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    let currentSessionId = sessionId;
    if (!currentSessionId) {
      currentSessionId = generateSessionId();
      setSessionId(currentSessionId);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SESSION_STORAGE_KEY, currentSessionId);
      }
    }

    const userBubble: ChatBubble = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userBubble]);
    if (!textOverride) setInput('');
    setSending(true);
    setError(null);

    try {
      const response = await apiClient.sendChatMessage({
        message: text,
        previous_response_id: previousResponseId,
        session_id: currentSessionId,
        actividadId: focus.focusedActivityCode || undefined,
        agentType: 'planificacion',
      });

      setSessionId(response.session_id);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SESSION_STORAGE_KEY, response.session_id);
      }
      setPreviousResponseId(response.response_id);
      setLastOrigin(response.origen_asistente);
      if (response.focus) {
        setFocus(response.focus);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: response.response_id,
          role: 'assistant',
          content: response.reply,
          timestamp: response.timestamp,
          origin: response.origen_asistente,
          toolsUsed: response.herramientas_usadas,
          responseId: response.response_id,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'No se pudo obtener respuesta del asistente.',
      );
    } finally {
      setSending(false);
    }
  };

  // Crea un nuevo sessionId y limpia la vista actual sin borrar sesiones previas en PostgreSQL
  const resetConversation = () => {
    const nextSessionId = generateSessionId();
    setSessionId(nextSessionId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SESSION_STORAGE_KEY, nextSessionId);
    }
    setMessages([]);
    setPreviousResponseId(undefined);
    setLastOrigin(null);
    setFocus({ ...EMPTY_FOCUS });
    setError(null);
  };

  return {
    sessionId,
    focus,
    clearFocus,
    previousResponseId,
    messages,
    input,
    setInput,
    sending,
    error,
    lastOrigin,
    sendMessage,
    resetConversation,
  };
}
