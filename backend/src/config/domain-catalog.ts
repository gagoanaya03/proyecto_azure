export const AREAS_OPERATIVAS = [
  'Desarrollo',
  'Diseño gráfico',
  'UI/UX',
  'Análisis y calidad',
] as const;

export type AreaOperativa = (typeof AREAS_OPERATIVAS)[number];

export const NIVELES_COMPLEJIDAD = ['Baja', 'Media', 'Alta'] as const;

export type NivelComplejidad = (typeof NIVELES_COMPLEJIDAD)[number];

export const ESTADOS_ACTIVIDAD = [
  'Pendiente',
  'En progreso',
  'En revisión',
  'Aceptada',
] as const;

export type EstadoActividad = (typeof ESTADOS_ACTIVIDAD)[number];

export const TIPOS_ACTIVIDAD_POR_AREA: Record<AreaOperativa, readonly string[]> = {
  Desarrollo: [
    'Desarrollo de componentes React',
    'Integración de API REST',
    'Autenticación JWT',
    'Diseño de entidades PostgreSQL',
    'Optimización de consultas backend',
  ],
  'Diseño gráfico': [
    'Diseño de identidad visual',
    'Piezas gráficas para campaña',
    'Recursos visuales corporativos',
    'Catálogo digital de periféricos',
    'Manual de marca y plantillas',
  ],
  'UI/UX': [
    'Prototipado en Figma',
    'Diseño de dashboard',
    'Flujos de experiencia de usuario',
    'Arquitectura de información',
    'Sistema de diseño y componentes',
  ],
  'Análisis y calidad': [
    'Pruebas funcionales',
    'Pruebas de API',
    'Documentación técnica',
    'Casos de prueba y trazabilidad',
    'Auditoría de validación de datos',
  ],
};

export const PREDICTOR_COLUMNS = [
  'area',
  'tipo_actividad',
  'complejidad',
  'esfuerzo_estimado_horas',
  'plazo_horas',
  'carga_trabajo_horas',
  'disponibilidad_horas_dia',
  'dependencias_pendientes',
] as const;

export interface PredictorPayload {
  area: AreaOperativa;
  tipo_actividad: string;
  complejidad: NivelComplejidad;
  esfuerzo_estimado_horas: number;
  plazo_horas: number;
  carga_trabajo_horas: number;
  disponibilidad_horas_dia: number;
  dependencias_pendientes: number;
}

export function isValidTipoActividadForArea(
  area: string,
  tipoActividad: string,
): boolean {
  const catalog = TIPOS_ACTIVIDAD_POR_AREA[area as AreaOperativa];
  if (!catalog) return false;
  return catalog.includes(tipoActividad);
}
