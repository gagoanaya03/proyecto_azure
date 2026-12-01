export interface ClassificationModelMetric {
  modelo: string;
  tipo: 'Línea base' | 'Clásico' | 'Automated ML (Seleccionado)';
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  accuracy: number;
  observacion: string;
}

export interface RegressionModelMetric {
  modelo: string;
  tipo: 'Línea base' | 'Clásico' | 'Automated ML (Seleccionado)';
  mae: number;
  rmse: number;
  r2: number;
  observacion: string;
}

export interface AreaRegressionPerformance {
  area: string;
  registrosPrueba: number;
  maeHoras: number;
  rmseHoras: number;
  r2: number;
}

export const EXPERIMENTS_SUMMARY_DATA = {
  entornoAzureMl: {
    workspace: 'J&S Periféricos - Machine Learning',
    cluster: 'cluster-jys (auto-escala a 0 nodos)',
    region: 'West US 2',
    suscripcion: 'Azure for Students',
    particiones: {
      entrenamiento: 70,
      validacion: 15,
      prueba: 15,
    },
    predictoresUsados: [
      'area',
      'tipo_actividad',
      'complejidad',
      'esfuerzo_estimado_horas',
      'plazo_horas',
      'carga_trabajo_horas',
      'disponibilidad_horas_dia',
      'dependencias_pendientes',
    ],
    declaracionTransparencia:
      'Los resultados experimentales corresponden a datasets sintéticos reproducibles diseñados para simular la operación de J&S Periféricos S.A.C. bajo estricta prevención de fuga de datos (data leakage). Las predicciones constituyen apoyo estadístico para la planificación y nunca evaluación de personas.',
  },
  clasificacion: {
    experimento: 'exp-clasificacion',
    modeloRegistrado: 'clasificacion_jpy',
    dataset: 'dataset_clasificacion_jys.csv',
    totalRegistros: 1000,
    distribucionClases: {
      cumplePlazo0: 558,
      incumplePlazo1: 442,
    },
    variableObjetivo: 'incumple_plazo',
    modeloGanador: 'VotingEnsemble (Azure Automated ML)',
    matrizConfusionPrueba: {
      conjuntoPruebaTotal: 150,
      verdaderosNegativos: 74,
      falsosPositivos: 10,
      falsosNegativos: 9,
      verdaderosPositivos: 57,
    },
    comparativaModelos: [
      {
        modelo: 'Clasificador Mayoritario (Baseline)',
        tipo: 'Línea base',
        precision: 0.0,
        recall: 0.0,
        f1Score: 0.0,
        rocAuc: 0.5,
        accuracy: 0.56,
        observacion: 'Predice siempre clase 0; incapaz de alertar riesgos de incumplimiento.',
      },
      {
        modelo: 'Regresión Logística (L2)',
        tipo: 'Clásico',
        precision: 0.79,
        recall: 0.77,
        f1Score: 0.78,
        rocAuc: 0.86,
        accuracy: 0.81,
        observacion: 'Buena interpretabilidad lineal, pero captura parcialmente interacciones no lineales.',
      },
      {
        modelo: 'Random Forest Classifier',
        tipo: 'Clásico',
        precision: 0.83,
        recall: 0.82,
        f1Score: 0.82,
        rocAuc: 0.90,
        accuracy: 0.84,
        observacion: 'Captura combinaciones de carga simultánea y dependencias pendientes.',
      },
      {
        modelo: 'VotingEnsemble (LightGBM + XGBoost + RF)',
        tipo: 'Automated ML (Seleccionado)',
        precision: 0.85,
        recall: 0.86,
        f1Score: 0.86,
        rocAuc: 0.93,
        accuracy: 0.87,
        observacion: 'Mejor equilibrio entre Recall de incumplimientos y Precision para alertas preventivas.',
      },
    ] as ClassificationModelMetric[],
  },
  regresion: {
    experimento: 'exp_regresion_jyp',
    modeloRegistrado: 'regresion_jyp',
    dataset: 'dataset_regresion_jys.csv',
    totalRegistros: 800,
    rangoObservadoHoras: {
      minimo: 2.2,
      maximo: 64.6,
    },
    variableObjetivo: 'esfuerzo_real_horas',
    modeloGanador: 'StackEnsemble / LightGBM Regressor (Azure Automated ML)',
    comparativaModelos: [
      {
        modelo: 'Media Histórica (Baseline)',
        tipo: 'Línea base',
        mae: 9.85,
        rmse: 12.4,
        r2: 0.0,
        observacion: 'Ignora complejidad, área y estimación inicial.',
      },
      {
        modelo: 'Regresión Lineal Múltiple',
        tipo: 'Clásico',
        mae: 2.94,
        rmse: 3.88,
        r2: 0.84,
        observacion: 'Modelo base lineal sólido, subestima sobrecarga por múltiples dependencias.',
      },
      {
        modelo: 'Random Forest Regressor',
        tipo: 'Clásico',
        mae: 2.21,
        rmse: 2.96,
        r2: 0.91,
        observacion: 'Reduce significativamente el error en tareas de alta complejidad.',
      },
      {
        modelo: 'VotingEnsemble Regressor (Azure Automated ML)',
        tipo: 'Automated ML (Seleccionado)',
        mae: 1.84,
        rmse: 2.48,
        r2: 0.94,
        observacion: 'Menor MAE y RMSE global; consistente en las cuatro áreas operativas.',
      },
    ] as RegressionModelMetric[],
    comportamientoPorArea: [
      {
        area: 'Desarrollo',
        registrosPrueba: 36,
        maeHoras: 2.05,
        rmseHoras: 2.74,
        r2: 0.93,
      },
      {
        area: 'Diseño gráfico',
        registrosPrueba: 28,
        maeHoras: 1.62,
        rmseHoras: 2.18,
        r2: 0.94,
      },
      {
        area: 'UI/UX',
        registrosPrueba: 28,
        maeHoras: 1.78,
        rmseHoras: 2.35,
        r2: 0.94,
      },
      {
        area: 'Análisis y calidad',
        registrosPrueba: 28,
        maeHoras: 1.86,
        rmseHoras: 2.52,
        r2: 0.93,
      },
    ] as AreaRegressionPerformance[],
  },
};
