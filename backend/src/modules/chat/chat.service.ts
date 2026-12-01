import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ChatRepository } from './chat.repository';
import { AgentType, ChatRequestDto } from './dto/chat-request.dto';
import { FoundryClient } from './foundry.client';
import { LocalAssistantEngine, SessionFocus } from './local-assistant.engine';

const EMPTY_FOCUS: SessionFocus = {
  focusedInternId: null,
  focusedActivityCode: null,
  focusedArea: null,
};

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private readonly sessionFocusMap = new Map<string, SessionFocus>();

  constructor(
    private readonly repository: ChatRepository,
    private readonly foundryClient: FoundryClient,
    private readonly localEngine: LocalAssistantEngine,
  ) {}

  clearSessionFocus(sessionId: string) {
    const cleanId = sessionId.trim();
    if (cleanId) {
      this.sessionFocusMap.set(cleanId, { ...EMPTY_FOCUS });
    }
    return {
      session_id: cleanId,
      focus: { ...EMPTY_FOCUS },
    };
  }

  async getSessionHistory(sessionId: string) {
    const cleanId = sessionId.trim();
    if (!cleanId) {
      return {
        session_id: '',
        last_response_id: null,
        last_activity_code: null,
        focus: { ...EMPTY_FOCUS },
        messages: [],
      };
    }

    const turns = await this.repository.findBySessionId(cleanId);
    const messages: Array<{
      id: string;
      role: 'user' | 'assistant';
      content: string;
      timestamp: string;
      origin?: string;
      toolsUsed?: string[];
      responseId?: string;
    }> = [];

    let lastActivityCode: string | null = null;
    for (const turn of turns) {
      if (turn.actividad?.codigo) {
        lastActivityCode = turn.actividad.codigo;
      }
      const iso = turn.timestamp.toISOString();
      messages.push({
        id: `user-${turn.id}`,
        role: 'user',
        content: turn.mensaje_usuario,
        timestamp: iso,
      });
      messages.push({
        id: turn.response_id,
        role: 'assistant',
        content: turn.respuesta_asistente,
        timestamp: iso,
        origin: turn.origen_asistente,
        toolsUsed: turn.herramientas_usadas,
        responseId: turn.response_id,
      });
    }

    const lastTurn = turns[turns.length - 1];
    const focus = this.sessionFocusMap.get(cleanId) ?? {
      focusedInternId: null,
      focusedActivityCode: lastActivityCode,
      focusedArea: null,
    };

    return {
      session_id: cleanId,
      last_response_id: lastTurn?.response_id ?? null,
      last_activity_code: focus.focusedActivityCode,
      focus,
      messages,
    };
  }

  async handleMessage(dto: ChatRequestDto) {
    const agentType: AgentType = dto.agentType ?? 'planificacion';
    const sessionId =
      dto.session_id?.trim() || `sess_${randomUUID().slice(0, 12)}`;

    const sessionTurns = await this.repository.findBySessionId(sessionId);
    const existingFocus = this.sessionFocusMap.get(sessionId);

    let previousActivityCode: string | undefined =
      existingFocus?.focusedActivityCode ?? undefined;
    let previousActivityId: string | null = null;

    if (!existingFocus) {
      for (let i = sessionTurns.length - 1; i >= 0; i--) {
        const t = sessionTurns[i];
        if (t.actividad) {
          previousActivityCode = t.actividad.codigo;
          previousActivityId = t.actividad.id;
          break;
        }
      }
    }

    const currentFocus: SessionFocus = existingFocus ?? {
      focusedInternId: null,
      focusedActivityCode: dto.actividadId ?? previousActivityCode ?? null,
      focusedArea: null,
    };

    const effectivePreviousResponseId =
      dto.previous_response_id ??
      sessionTurns[sessionTurns.length - 1]?.response_id;

    let resolvedActivityId: string | null = null;
    if (dto.actividadId && !existingFocus) {
      resolvedActivityId = await this.repository.resolveActivityId(
        dto.actividadId,
      );
    }

    let reply: string;
    let responseId: string;
    let toolsUsed: string[];
    let origin: 'MICROSOFT_FOUNDRY' | 'LOCAL_ASSISTANT_FALLBACK';
    let updatedFocus: SessionFocus = currentFocus;

    if (this.foundryClient.isConfigured()) {
      try {
        const foundryRes = await this.foundryClient.sendTurn({
          message: dto.message,
          previousResponseId: effectivePreviousResponseId,
          contextActivityCode:
            dto.actividadId ?? currentFocus.focusedActivityCode ?? undefined,
          agentType,
        });
        reply = foundryRes.reply;
        responseId = foundryRes.responseId;
        toolsUsed = foundryRes.toolsUsed;
        origin = foundryRes.origin;
      } catch (error) {
        this.logger.warn(
          `Microsoft Foundry no disponible (${error instanceof Error ? error.message : 'error'}). Activando respaldo local fundamentado en PostgreSQL.`,
        );
        const localRes = await this.localEngine.generateGroundedReply({
          message: dto.message,
          agentType,
          contextActivityCode: dto.actividadId,
          previousActivityCode,
          sessionFocus: currentFocus,
        });
        reply = localRes.reply;
        responseId = localRes.responseId;
        toolsUsed = localRes.toolsUsed;
        origin = localRes.origin;
        updatedFocus = localRes.updatedFocus;
        resolvedActivityId = localRes.resolvedActivityId ?? null;
      }
    } else {
      const localRes = await this.localEngine.generateGroundedReply({
        message: dto.message,
        agentType,
        contextActivityCode: dto.actividadId,
        previousActivityCode,
        sessionFocus: currentFocus,
      });
      reply = localRes.reply;
      responseId = localRes.responseId;
      toolsUsed = localRes.toolsUsed;
      origin = localRes.origin;
      updatedFocus = localRes.updatedFocus;
      resolvedActivityId = localRes.resolvedActivityId ?? null;
    }

    // Actualiza el foco vivo de la sesión (sobrescribiendo entidades anteriores)
    this.sessionFocusMap.set(sessionId, updatedFocus);

    await this.repository.saveInteraction({
      session_id: sessionId,
      previous_response_id: effectivePreviousResponseId ?? null,
      response_id: responseId,
      actividadId: resolvedActivityId ?? previousActivityId,
      agent_type: agentType,
      mensaje_usuario: dto.message,
      respuesta_asistente: reply,
      origen_asistente: origin,
      herramientas_usadas: toolsUsed,
    });

    return {
      session_id: sessionId,
      response_id: responseId,
      previous_response_id: effectivePreviousResponseId ?? null,
      agentType,
      origen_asistente: origin,
      herramientas_usadas: toolsUsed,
      focus: updatedFocus,
      reply,
      timestamp: new Date().toISOString(),
    };
  }
}
