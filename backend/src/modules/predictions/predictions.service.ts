import { Injectable } from '@nestjs/common';
import {
  AreaOperativa,
  isValidTipoActividadForArea,
  NivelComplejidad,
  PredictorPayload,
} from '../../config/domain-catalog';
import { AppError } from '../../shared/errors/app-error';
import { AzureMlClient } from './azure-ml.client';
import { CreatePredictionDto } from './dto/create-prediction.dto';
import { PredictionsRepository } from './predictions.repository';

@Injectable()
export class PredictionsService {
  constructor(
    private readonly azureMlClient: AzureMlClient,
    private readonly repository: PredictionsRepository,
  ) {}

  async runDualInferenceForPredictors(
    predictors: PredictorPayload,
    actividadId?: string,
  ) {
    if (!isValidTipoActividadForArea(predictors.area, predictors.tipo_actividad)) {
      throw new AppError(
        `El tipo_actividad "${predictors.tipo_actividad}" no pertenece al catálogo del área "${predictors.area}".`,
        400,
        'INVALID_ACTIVITY_TYPE_FOR_AREA',
      );
    }

    // Ejecución estrictamente independiente y en paralelo sobre los mismos 8 predictores
    const [classification, regression] = await Promise.all([
      this.azureMlClient.predictClassification(predictors),
      this.azureMlClient.predictRegression(predictors),
    ]);

    const origen_inferencia =
      classification.origen === 'AZURE_ML_ENDPOINT' &&
      regression.origen === 'AZURE_ML_ENDPOINT'
        ? 'AZURE_ML_ENDPOINT'
        : 'LOCAL_MODEL_FALLBACK';

    if (actividadId) {
      const saved = await this.repository.createPrediction({
        actividadId,
        incumple_plazo: classification.incumple_plazo,
        probabilidad_incumplimiento: classification.probabilidad_incumplimiento,
        esfuerzo_predicho_horas: regression.esfuerzo_predicho_horas,
        origen_inferencia,
        origen_clasificacion: classification.origen,
        origen_regresion: regression.origen,
      });

      return saved;
    }

    return {
      incumple_plazo: classification.incumple_plazo,
      probabilidad_incumplimiento: classification.probabilidad_incumplimiento,
      esfuerzo_predicho_horas: regression.esfuerzo_predicho_horas,
      origen_inferencia,
      origen_clasificacion: classification.origen,
      origen_regresion: regression.origen,
      fecha_prediccion: new Date().toISOString(),
    };
  }

  async executePrediction(dto: CreatePredictionDto) {
    if (dto.actividadId) {
      const activity = await this.repository.findActivityByIdOrCode(
        dto.actividadId,
      );
      if (!activity) {
        throw new AppError(
          `No se encontró la actividad "${dto.actividadId}".`,
          404,
          'ACTIVITY_NOT_FOUND',
        );
      }

      const predictors: PredictorPayload = {
        area: activity.area as AreaOperativa,
        tipo_actividad: activity.tipo_actividad,
        complejidad: activity.complejidad as NivelComplejidad,
        esfuerzo_estimado_horas: activity.esfuerzo_estimado_horas,
        plazo_horas: activity.plazo_horas,
        carga_trabajo_horas: activity.carga_trabajo_horas,
        disponibilidad_horas_dia: activity.disponibilidad_horas_dia,
        dependencias_pendientes: activity.dependencias_pendientes,
      };

      const prediction = await this.runDualInferenceForPredictors(
        predictors,
        activity.id,
      );

      return {
        actividadCodigo: activity.codigo,
        prediccion: prediction,
      };
    }

    const predictors: PredictorPayload = {
      area: dto.area as AreaOperativa,
      tipo_actividad: dto.tipo_actividad as string,
      complejidad: dto.complejidad as NivelComplejidad,
      esfuerzo_estimado_horas: dto.esfuerzo_estimado_horas as number,
      plazo_horas: dto.plazo_horas as number,
      carga_trabajo_horas: dto.carga_trabajo_horas as number,
      disponibilidad_horas_dia: dto.disponibilidad_horas_dia as number,
      dependencias_pendientes: dto.dependencias_pendientes as number,
    };

    const prediction = await this.runDualInferenceForPredictors(predictors);
    return { prediccion: prediction };
  }
}
