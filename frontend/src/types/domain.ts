export type AreaOperativa =
  | 'Desarrollo'
  | 'Diseño gráfico'
  | 'UI/UX'
  | 'Análisis y calidad';

export type NivelComplejidad = 'Baja' | 'Media' | 'Alta';

export type OrigenInferencia = 'AZURE_ML_ENDPOINT' | 'LOCAL_MODEL_FALLBACK';

export type OrigenAsistente = 'MICROSOFT_FOUNDRY' | 'LOCAL_ASSISTANT_FALLBACK';

export type AgentType = 'planificacion';

export interface PrediccionRecord {
  id: string;
  actividadId: string;
  incumple_plazo: number;
  probabilidad_incumplimiento: number;
  esfuerzo_predicho_horas: number;
  origen_inferencia: OrigenInferencia;
  origen_clasificacion?: string;
  origen_regresion?: string;
  fecha_prediccion: string;
}

export interface ProyectoSummary {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado?: string;
}

export interface PracticanteSummary {
  id: string;
  codigo: string;
  nombre: string;
  cicloAcademico: string;
  githubUser?: string;
  areaId?: string;
  area?: { id: string; nombre: string };
}

export interface ActividadItem {
  id: string;
  codigo: string;
  titulo: string;
  estado: string;
  fechaAsignacion: string;
  fechaLimite: string;
  proyecto: ProyectoSummary;
  practicante: PracticanteSummary;
  area: AreaOperativa;
  tipo_actividad: string;
  complejidad: NivelComplejidad;
  esfuerzo_estimado_horas: number;
  plazo_horas: number;
  carga_trabajo_horas: number;
  disponibilidad_horas_dia: number;
  dependencias_pendientes: number;
  ultimaPrediccion: PrediccionRecord | null;
}

export interface ActividadDetail extends ActividadItem {
  predicciones: PrediccionRecord[];
}

export interface DashboardKpis {
  totalActividades: number;
  actividadesAltoRiesgo: number;
  actividadesEnPlazo: number;
  promedioEsfuerzoEstimado: number;
  promedioEsfuerzoPredicho: number;
  distribucionPorArea: Array<{
    area: AreaOperativa;
    total: number;
    altoRiesgo: number;
  }>;
}

export interface ActivitiesListResponse {
  kpis: DashboardKpis;
  items: ActividadItem[];
}

export interface CatalogsResponse {
  areas: Array<{
    id: string;
    nombre: AreaOperativa;
    descripcion: string;
    tiposActividad: string[];
  }>;
  proyectos: ProyectoSummary[];
  practicantes: PracticanteSummary[];
  dominio: {
    areas: AreaOperativa[];
    complejidades: NivelComplejidad[];
    tiposActividadPorArea: Record<AreaOperativa, string[]>;
  };
}

export interface CreateActivityPayload {
  titulo: string;
  proyectoId: string;
  practicanteId: string;
  area: AreaOperativa;
  tipo_actividad: string;
  complejidad: NivelComplejidad;
  esfuerzo_estimado_horas: number;
  plazo_horas: number;
  carga_trabajo_horas: number;
  disponibilidad_horas_dia: number;
  dependencias_pendientes: number;
  autoPredict?: boolean;
}

export interface SessionFocus {
  focusedInternId: string | null;
  focusedActivityCode: string | null;
  focusedArea: string | null;
}

export interface ChatResponse {
  session_id: string;
  response_id: string;
  previous_response_id: string | null;
  agentType: AgentType;
  origen_asistente: OrigenAsistente;
  herramientas_usadas: string[];
  focus?: SessionFocus;
  reply: string;
  timestamp: string;
}

export interface AssistantSessionResponse {
  session_id: string;
  last_response_id: string | null;
  last_activity_code: string | null;
  focus?: SessionFocus;
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    origin?: OrigenAsistente;
    toolsUsed?: string[];
    responseId?: string;
  }>;
}

export interface ExperimentsSummary {
  entornoAzureMl: {
    workspace: string;
    cluster: string;
    region: string;
    suscripcion: string;
    particiones: {
      entrenamiento: number;
      validacion: number;
      prueba: number;
    };
    predictoresUsados: string[];
    declaracionTransparencia: string;
  };
  clasificacion: {
    experimento: string;
    modeloRegistrado: string;
    dataset: string;
    totalRegistros: number;
    distribucionClases: {
      cumplePlazo0: number;
      incumplePlazo1: number;
    };
    variableObjetivo: string;
    modeloGanador: string;
    matrizConfusionPrueba: {
      conjuntoPruebaTotal: number;
      verdaderosNegativos: number;
      falsosPositivos: number;
      falsosNegativos: number;
      verdaderosPositivos: number;
    };
    comparativaModelos: Array<{
      modelo: string;
      tipo: string;
      precision: number;
      recall: number;
      f1Score: number;
      rocAuc: number;
      accuracy: number;
      observacion: string;
    }>;
  };
  regresion: {
    experimento: string;
    modeloRegistrado: string;
    dataset: string;
    totalRegistros: number;
    rangoObservadoHoras: {
      minimo: number;
      maximo: number;
    };
    variableObjetivo: string;
    modeloGanador: string;
    comparativaModelos: Array<{
      modelo: string;
      tipo: string;
      mae: number;
      rmse: number;
      r2: number;
      observacion: string;
    }>;
    comportamientoPorArea: Array<{
      area: string;
      registrosPrueba: number;
      maeHoras: number;
      rmseHoras: number;
      r2: number;
    }>;
  };
}
