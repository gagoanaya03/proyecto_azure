import { Injectable, Logger } from '@nestjs/common';
import {
  PREDICTOR_COLUMNS,
  PredictorPayload,
} from '../../config/domain-catalog';
import { loadEnvConfig } from '../../config/env.config';
import {
  ClassificationResult,
  LocalFallbackEngine,
  RegressionResult,
} from './local-fallback.engine';

@Injectable()
export class AzureMlClient {
  private readonly logger = new Logger(AzureMlClient.name);

  constructor(private readonly fallbackEngine: LocalFallbackEngine) {}

  private buildAzureMlPayload(input: PredictorPayload) {
    return {
      input_data: {
        columns: [...PREDICTOR_COLUMNS],
        data: [
          [
            input.area,
            input.tipo_actividad,
            input.complejidad,
            input.esfuerzo_estimado_horas,
            input.plazo_horas,
            input.carga_trabajo_horas,
            input.disponibilidad_horas_dia,
            input.dependencias_pendientes,
          ],
        ],
      },
    };
  }

  private async invokeEndpoint(
    url: string,
    apiKey: string,
    payload: unknown,
    timeoutMs: number,
  ): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Azure ML respondió HTTP ${response.status}`);
      }

      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async predictClassification(
    input: PredictorPayload,
  ): Promise<ClassificationResult> {
    const { azureMl } = loadEnvConfig();

    if (!azureMl.clasificacionUrl || !azureMl.clasificacionKey) {
      return this.fallbackEngine.predictClassification(input);
    }

    try {
      const raw = await this.invokeEndpoint(
        azureMl.clasificacionUrl,
        azureMl.clasificacionKey,
        this.buildAzureMlPayload(input),
        azureMl.timeoutMs,
      );

      const parsed = this.parseClassificationResponse(raw, input);
      return {
        ...parsed,
        origen: 'AZURE_ML_ENDPOINT',
      };
    } catch (error) {
      this.logger.warn(
        `Endpoint Azure ML clasificacion_jpy no disponible (${error instanceof Error ? error.message : 'error'}). Activando LOCAL_MODEL_FALLBACK.`,
      );
      return this.fallbackEngine.predictClassification(input);
    }
  }

  async predictRegression(input: PredictorPayload): Promise<RegressionResult> {
    const { azureMl } = loadEnvConfig();

    if (!azureMl.regresionUrl || !azureMl.regresionKey) {
      return this.fallbackEngine.predictRegression(input);
    }

    try {
      const raw = await this.invokeEndpoint(
        azureMl.regresionUrl,
        azureMl.regresionKey,
        this.buildAzureMlPayload(input),
        azureMl.timeoutMs,
      );

      const parsedHours = this.parseRegressionResponse(raw);
      return {
        esfuerzo_predicho_horas: Number(parsedHours.toFixed(2)),
        origen: 'AZURE_ML_ENDPOINT',
      };
    } catch (error) {
      this.logger.warn(
        `Endpoint Azure ML regresion_jyp no disponible (${error instanceof Error ? error.message : 'error'}). Activando LOCAL_MODEL_FALLBACK.`,
      );
      return this.fallbackEngine.predictRegression(input);
    }
  }

  private parseClassificationResponse(
    raw: unknown,
    input: PredictorPayload,
  ): { incumple_plazo: 0 | 1; probabilidad_incumplimiento: number } {
    // Soporta múltiples formatos estándar de Azure AutoML Online Endpoints
    if (Array.isArray(raw) && raw.length > 0) {
      const first = raw[0];
      if (typeof first === 'number') {
        const cls: 0 | 1 = first >= 0.5 ? 1 : 0;
        const fallbackProb =
          this.fallbackEngine.predictClassification(input)
            .probabilidad_incumplimiento;
        const prob =
          cls === 1 ? Math.max(0.55, fallbackProb) : Math.min(0.45, fallbackProb);
        return {
          incumple_plazo: cls,
          probabilidad_incumplimiento: Number(prob.toFixed(4)),
        };
      }
      if (Array.isArray(first) && first.length >= 2) {
        const prob1 = Number(first[1]);
        if (!Number.isNaN(prob1)) {
          return {
            incumple_plazo: prob1 >= 0.5 ? 1 : 0,
            probabilidad_incumplimiento: Number(
              Math.min(1, Math.max(0, prob1)).toFixed(4),
            ),
          };
        }
      }
    }

    if (typeof raw === 'object' && raw !== null) {
      const obj = raw as Record<string, unknown>;
      const preds = obj.predictions ?? obj.result ?? obj.Results;
      const probs = obj.probabilities ?? obj.proba;
      if (Array.isArray(probs) && Array.isArray(probs[0]) && probs[0].length >= 2) {
        const prob1 = Number(probs[0][1]);
        return {
          incumple_plazo: prob1 >= 0.5 ? 1 : 0,
          probabilidad_incumplimiento: Number(
            Math.min(1, Math.max(0, prob1)).toFixed(4),
          ),
        };
      }
      if (Array.isArray(preds) && preds.length > 0) {
        const cls: 0 | 1 = Number(preds[0]) >= 0.5 ? 1 : 0;
        return {
          incumple_plazo: cls,
          probabilidad_incumplimiento: cls === 1 ? 0.72 : 0.24,
        };
      }
    }

    throw new Error('Formato de respuesta de clasificación no reconocido.');
  }

  private parseRegressionResponse(raw: unknown): number {
    if (Array.isArray(raw) && raw.length > 0) {
      const val = Number(raw[0]);
      if (!Number.isNaN(val) && val > 0) return val;
    }

    if (typeof raw === 'object' && raw !== null) {
      const obj = raw as Record<string, unknown>;
      const preds = obj.predictions ?? obj.result ?? obj.Results;
      if (Array.isArray(preds) && preds.length > 0) {
        const val = Number(preds[0]);
        if (!Number.isNaN(val) && val > 0) return val;
      }
    }

    throw new Error('Formato de respuesta de regresión no reconocido.');
  }
}
