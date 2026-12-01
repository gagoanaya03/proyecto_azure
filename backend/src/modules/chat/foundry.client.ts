import { Injectable, Logger } from '@nestjs/common';
import { DefaultAzureCredential } from '@azure/identity';
import OpenAI from 'openai';
import { loadEnvConfig } from '../../config/env.config';
import { ChatToolsService } from './chat-tools.service';
import { AgentType } from './dto/chat-request.dto';

export interface FoundryTurnResult {
  reply: string;
  responseId: string;
  toolsUsed: string[];
  origin: 'MICROSOFT_FOUNDRY';
}

const SYSTEM_PROMPTS: Record<AgentType, string> = {
  planificacion: `Eres asistente-jys, el intérprete operacional de J&S Periféricos S.A.C. (Empresa de Formación Práctica en Lima, Perú).
REGLAS ESTRICTAS DE INTEGRIDAD:
1. Anclaje obligatorio: NUNCA inventes probabilidades, horas, estados ni códigos de actividades. Cita EXCLUSIVAMENTE los valores devueltos por las herramientas JSON (consultar_actividad_por_id, listar_actividades_alto_riesgo, obtener_metricas_modelos).
2. Datos inexistentes: Si una herramienta devuelve { encontrado: false }, responde claramente que dicho código no existe en los registros actuales y NO sugieras valores aproximados.
3. Frontera de acción (Solo lectura): Tienes prohibido afirmar que modificaste un plazo, aprobaste una entrega o reasignaste una tarea. Solo puedes recomendar acciones preventivas al jefe de área.
4. Neutralidad ética: Evalúa únicamente las condiciones operativas de la actividad (complejidad, plazo_horas, carga_trabajo_horas, disponibilidad_horas_dia, dependencias_pendientes). Jamás juzgues la capacidad, velocidad o responsabilidad personal de un practicante.
5. Recomendaciones cuantitativas accionables: (a) Si dependencias_pendientes > 0, prioriza liberar esos bloqueos primero; (b) si esfuerzo_predicho_horas + carga_trabajo_horas supera plazo_horas, indica el déficit exacto en horas a ampliar o redistribuir; (c) calcula las jornadas efectivas reales según disponibilidad_horas_dia; (d) si la actividad cabe con holgura y sin bloqueos, confirma explícitamente que es viable sin cambios.
6. Transparencia estadística: Recuerda brevemente que las predicciones son referencias estadísticas basadas en datos sintéticos y que la decisión final corresponde al jefe de área.`,
};

@Injectable()
export class FoundryClient {
  private readonly logger = new Logger(FoundryClient.name);

  constructor(private readonly toolsService: ChatToolsService) {}

  isConfigured(): boolean {
    const { foundry } = loadEnvConfig();
    return Boolean(
      foundry.projectEndpoint &&
        (foundry.apiKey || foundry.useDefaultCredential),
    );
  }

  private async createClient(): Promise<OpenAI> {
    const { foundry } = loadEnvConfig();
    const baseURL = `${foundry.projectEndpoint.replace(/\/$/, '')}/openai`;

    if (foundry.apiKey) {
      return new OpenAI({
        apiKey: foundry.apiKey,
        baseURL,
        defaultQuery: { 'api-version': foundry.apiVersion },
        defaultHeaders: { 'api-key': foundry.apiKey },
      });
    }

    const credential = new DefaultAzureCredential();
    const token = await credential.getToken(
      'https://ai.azure.com/.default',
    );
    return new OpenAI({
      apiKey: token.token,
      baseURL,
      defaultQuery: { 'api-version': foundry.apiVersion },
      defaultHeaders: { Authorization: `Bearer ${token.token}` },
    });
  }

  private getModelForAgent(_agentType: AgentType): string {
    const { foundry } = loadEnvConfig();
    return foundry.modelPlanificacion;
  }

  private getToolDefinitions(_agentType: AgentType) {
    return [
      {
        type: 'function',
        name: 'consultar_actividad_por_id',
        description:
          'Recupera de PostgreSQL los 8 predictores congelados y la última predicción de una actividad por su código (ej. ACT-101) o UUID.',
        parameters: {
          type: 'object',
          properties: {
            codigo_actividad: {
              type: 'string',
              description: 'Código o UUID de la actividad (ej. ACT-101).',
            },
          },
          required: ['codigo_actividad'],
        },
      },
      {
        type: 'function',
        name: 'listar_actividades_alto_riesgo',
        description:
          'Lista las actividades registradas con incumple_plazo = 1 ordenadas por probabilidad_incumplimiento descendente.',
        parameters: {
          type: 'object',
          properties: {
            area: {
              type: 'string',
              description:
                'Área opcional: Desarrollo, Diseño gráfico, UI/UX o Análisis y calidad.',
            },
          },
        },
      },
      {
        type: 'function',
        name: 'obtener_metricas_modelos',
        description:
          'Devuelve las métricas aprobadas de Fase I de Azure ML (Precision, Recall, F1, ROC-AUC, MAE, RMSE, R2).',
        parameters: {
          type: 'object',
          properties: {},
        },
      },
    ];
  }

  private async executeToolCall(
    name: string,
    rawArgs: string,
  ): Promise<string> {
    let args: Record<string, string> = {};
    try {
      args = rawArgs ? (JSON.parse(rawArgs) as Record<string, string>) : {};
    } catch {
      args = {};
    }

    switch (name) {
      case 'consultar_actividad_por_id':
        return JSON.stringify(
          await this.toolsService.consultarActividadPorId(
            args.codigo_actividad ?? '',
          ),
        );
      case 'listar_actividades_alto_riesgo':
        return JSON.stringify(
          await this.toolsService.listarActividadesAltoRiesgo(args.area),
        );
      case 'obtener_metricas_modelos':
        return JSON.stringify(this.toolsService.obtenerMetricasModelos());
      default:
        return JSON.stringify({
          error: `Herramienta desconocida: ${name}`,
        });
    }
  }

  async sendTurn(params: {
    message: string;
    previousResponseId?: string;
    contextActivityCode?: string;
    agentType: AgentType;
  }): Promise<FoundryTurnResult> {
    const client = await this.createClient();
    const model = this.getModelForAgent(params.agentType);
    const tools = this.getToolDefinitions(params.agentType);
    const toolsUsed: string[] = [];

    const userContent = params.contextActivityCode
      ? `[Contexto de actividad seleccionada: ${params.contextActivityCode}]\n${params.message}`
      : params.message;

    // Llamada a Responses API de Microsoft Foundry con encadenamiento previous_response_id
    const responsesApi = (client as unknown as {
      responses: {
        create: (body: Record<string, unknown>) => Promise<{
          id: string;
          output_text?: string;
          output?: Array<{
            type: string;
            call_id?: string;
            name?: string;
            arguments?: string;
          }>;
        }>;
      };
    }).responses;

    let response = await responsesApi.create({
      model,
      instructions: SYSTEM_PROMPTS[params.agentType],
      input: userContent,
      tools,
      ...(params.previousResponseId
        ? { previous_response_id: params.previousResponseId }
        : {}),
    });

    // Bucle de Function Calling controlado (máximo 4 rondas)
    for (let step = 0; step < 4; step++) {
      const functionCalls = (response.output ?? []).filter(
        (item) => item.type === 'function_call' && item.name && item.call_id,
      );

      if (functionCalls.length === 0) {
        break;
      }

      const toolOutputs = [];
      for (const call of functionCalls) {
        const toolName = call.name as string;
        toolsUsed.push(toolName);
        const output = await this.executeToolCall(
          toolName,
          call.arguments ?? '{}',
        );
        toolOutputs.push({
          type: 'function_call_output',
          call_id: call.call_id,
          output,
        });
      }

      response = await responsesApi.create({
        model,
        instructions: SYSTEM_PROMPTS[params.agentType],
        previous_response_id: response.id,
        input: toolOutputs,
        tools,
      });
    }

    const reply =
      response.output_text?.trim() ||
      'No se recibió texto de respuesta desde Microsoft Foundry.';

    this.logger.log(
      `Respuesta generada desde Microsoft Foundry (${model}) con response_id=${response.id}`,
    );

    return {
      reply,
      responseId: response.id,
      toolsUsed: Array.from(new Set(toolsUsed)),
      origin: 'MICROSOFT_FOUNDRY',
    };
  }
}
