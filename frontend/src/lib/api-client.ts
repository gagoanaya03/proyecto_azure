import {
  ActividadDetail,
  ActivitiesListResponse,
  AgentType,
  AssistantSessionResponse,
  CatalogsResponse,
  ChatResponse,
  CreateActivityPayload,
  ExperimentsSummary,
  PrediccionRecord,
} from '@/types/domain';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
).replace(/\/$/, '');

export class ApiRequestError extends Error {
  public readonly statusCode: number;
  public readonly details?: string | string[];

  constructor(message: string, statusCode: number, details?: string | string[]) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const rawMsg = payload?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.join(' · ')
      : typeof rawMsg === 'string'
        ? rawMsg
        : `Error de comunicación con el servidor (HTTP ${response.status}).`;
    throw new ApiRequestError(message, response.status, rawMsg);
  }

  return payload as T;
}

export const apiClient = {
  getCatalogs(): Promise<CatalogsResponse> {
    return request<CatalogsResponse>('/catalogs');
  },

  getActivities(params?: {
    area?: string;
    complejidad?: string;
    riesgo?: string;
    search?: string;
    sortBy?: string;
  }): Promise<ActivitiesListResponse> {
    const query = new URLSearchParams();
    if (params?.area) query.set('area', params.area);
    if (params?.complejidad) query.set('complejidad', params.complejidad);
    if (params?.riesgo) query.set('riesgo', params.riesgo);
    if (params?.search) query.set('search', params.search);
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    const qs = query.toString();
    return request<ActivitiesListResponse>(`/activities${qs ? `?${qs}` : ''}`);
  },

  getActivityById(idOrCode: string): Promise<ActividadDetail> {
    return request<ActividadDetail>(`/activities/${encodeURIComponent(idOrCode)}`);
  },

  createActivity(payload: CreateActivityPayload): Promise<ActividadDetail> {
    return request<ActividadDetail>('/activities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  runPrediction(actividadId: string): Promise<{
    actividadCodigo: string;
    prediccion: PrediccionRecord;
  }> {
    return request('/predictions', {
      method: 'POST',
      body: JSON.stringify({ actividadId }),
    });
  },

  sendChatMessage(payload: {
    message: string;
    previous_response_id?: string;
    session_id?: string;
    actividadId?: string;
    agentType?: AgentType;
  }): Promise<ChatResponse> {
    return request<ChatResponse>('/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAssistantSession(sessionId: string): Promise<AssistantSessionResponse> {
    return request<AssistantSessionResponse>(
      `/api/assistant/sessions/${encodeURIComponent(sessionId)}`,
    );
  },

  clearAssistantFocus(sessionId: string): Promise<{ session_id: string }> {
    return request<{ session_id: string }>(
      `/api/assistant/sessions/${encodeURIComponent(sessionId)}/focus`,
      { method: 'DELETE' },
    );
  },

  getExperimentsSummary(): Promise<ExperimentsSummary> {
    return request<ExperimentsSummary>('/experiments/summary');
  },
};
