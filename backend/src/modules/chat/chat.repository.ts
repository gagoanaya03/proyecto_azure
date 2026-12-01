import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class ChatRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByResponseId(responseId: string) {
    return this.prisma.historialConsulta.findUnique({
      where: { response_id: responseId },
      include: {
        actividad: {
          include: {
            predicciones: { orderBy: { fecha_prediccion: 'desc' }, take: 1 },
          },
        },
      },
    });
  }

  async findBySessionId(sessionId: string) {
    return this.prisma.historialConsulta.findMany({
      where: { session_id: sessionId },
      orderBy: { timestamp: 'asc' },
      take: 50,
      include: {
        actividad: {
          select: { id: true, codigo: true, titulo: true },
        },
      },
    });
  }

  async resolveActivityId(idOrCode?: string): Promise<string | null> {
    if (!idOrCode) return null;
    const found = await this.prisma.actividad.findFirst({
      where: {
        OR: [{ id: idOrCode }, { codigo: idOrCode.toUpperCase() }],
      },
      select: { id: true },
    });
    return found?.id ?? null;
  }

  async saveInteraction(data: {
    session_id: string;
    previous_response_id?: string | null;
    response_id: string;
    actividadId?: string | null;
    agent_type: string;
    mensaje_usuario: string;
    respuesta_asistente: string;
    origen_asistente: string;
    herramientas_usadas: string[];
  }) {
    return this.prisma.historialConsulta.create({
      data: {
        session_id: data.session_id,
        previous_response_id: data.previous_response_id ?? null,
        response_id: data.response_id,
        actividadId: data.actividadId ?? null,
        agent_type: data.agent_type,
        mensaje_usuario: data.mensaje_usuario,
        respuesta_asistente: data.respuesta_asistente,
        origen_asistente: data.origen_asistente,
        herramientas_usadas: data.herramientas_usadas,
      },
    });
  }
}
