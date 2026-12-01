import { Injectable } from '@nestjs/common';
import { PredictorPayload } from '../../config/domain-catalog';

export interface ClassificationResult {
  incumple_plazo: 0 | 1;
  probabilidad_incumplimiento: number;
  origen: 'AZURE_ML_ENDPOINT' | 'LOCAL_MODEL_FALLBACK';
}

export interface RegressionResult {
  esfuerzo_predicho_horas: number;
  origen: 'AZURE_ML_ENDPOINT' | 'LOCAL_MODEL_FALLBACK';
}

/**
 * Motor determinista de respaldo controlado (LOCAL_MODEL_FALLBACK).
 * Respeta estrictamente la independencia entre ambos modelos:
 * - Clasificación y Regresión consumen únicamente los 8 predictores de asignación.
 * - La salida de regresión nunca alimenta a clasificación ni viceversa.
 */
@Injectable()
export class LocalFallbackEngine {
  predictClassification(input: PredictorPayload): ClassificationResult {
    // Capacidad efectiva considerando disponibilidad diaria sobre jornada base de 8h
    const factorDisponibilidad = input.disponibilidad_horas_dia / 8;
    const capacidadEfectivaPlazo = Math.max(
      1,
      input.plazo_horas * (0.35 + 0.65 * factorDisponibilidad),
    );

    // Presión de esfuerzo propio + carga simultánea contra la capacidad efectiva
    const cargaTotalComprometida =
      input.esfuerzo_estimado_horas + input.carga_trabajo_horas * 0.68;
    const ratioPresion = cargaTotalComprometida / capacidadEfectivaPlazo;

    // Ponderadores por complejidad y área
    const complejidadPeso =
      input.complejidad === 'Alta'
        ? 0.55
        : input.complejidad === 'Media'
          ? 0.15
          : -0.25;

    const areaPeso =
      input.area === 'Desarrollo'
        ? 0.18
        : input.area === 'Análisis y calidad'
          ? 0.1
          : input.area === 'UI/UX'
            ? 0.05
            : 0.0;

    // Penalizaciones multifactoriales (dependencias bloqueantes y baja disponibilidad)
    const penalizacionDependencias = input.dependencias_pendientes * 0.68;
    const penalizacionDisponibilidadBaja =
      input.disponibilidad_horas_dia < 4
        ? (4 - input.disponibilidad_horas_dia) * 0.35
        : -((input.disponibilidad_horas_dia - 4) * 0.12);

    // Logit calibrado alrededor de ratioPresion = 1.05
    const logit =
      -2.35 +
      (ratioPresion - 0.72) * 3.2 +
      complejidadPeso +
      areaPeso +
      penalizacionDependencias +
      penalizacionDisponibilidadBaja;

    const rawProb = 1 / (1 + Math.exp(-logit));
    const probabilidad = Number(Math.min(0.98, Math.max(0.03, rawProb)).toFixed(4));
    const incumple_plazo: 0 | 1 = probabilidad >= 0.5 ? 1 : 0;

    return {
      incumple_plazo,
      probabilidad_incumplimiento: probabilidad,
      origen: 'LOCAL_MODEL_FALLBACK',
    };
  }

  predictRegression(input: PredictorPayload): RegressionResult {
    // Factor de desviación típica por complejidad y área (independiente de clasificación)
    const multiplicadorComplejidad =
      input.complejidad === 'Alta'
        ? 1.18
        : input.complejidad === 'Media'
          ? 1.07
          : 0.98;

    const ajusteArea =
      input.area === 'Desarrollo'
        ? 1.06
        : input.area === 'Análisis y calidad'
          ? 1.03
          : input.area === 'UI/UX'
            ? 1.01
            : 0.99;

    // Sobrecarga por retrabajo/coordinación de dependencias y cambio de contexto por carga simultánea
    const horasDependencias = input.dependencias_pendientes * 1.45;
    const horasCambioContexto = Math.min(8, input.carga_trabajo_horas * 0.09);
    const ajusteFragmentacion =
      input.disponibilidad_horas_dia < 4
        ? (4 - input.disponibilidad_horas_dia) * 0.45
        : 0;

    const estimadoBruto =
      input.esfuerzo_estimado_horas * multiplicadorComplejidad * ajusteArea +
      horasDependencias +
      horasCambioContexto +
      ajusteFragmentacion;

    // Acotado al rango observado del dataset sintético de regresión (2.2 a 64.6 h)
    const acotado = Math.min(64.6, Math.max(2.2, estimadoBruto));

    return {
      esfuerzo_predicho_horas: Number(acotado.toFixed(2)),
      origen: 'LOCAL_MODEL_FALLBACK',
    };
  }
}
