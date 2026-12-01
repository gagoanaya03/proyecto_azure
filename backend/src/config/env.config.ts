export interface AppEnvConfig {
  nodeEnv: string;
  port: number;
  corsOrigins: string[];
  databaseUrl: string;
  azureMl: {
    clasificacionUrl: string;
    clasificacionKey: string;
    regresionUrl: string;
    regresionKey: string;
    timeoutMs: number;
  };
  foundry: {
    projectEndpoint: string;
    apiKey: string;
    apiVersion: string;
    modelPlanificacion: string;
    modelRrhh: string;
    modelSoporte: string;
    agentName: string;
    useDefaultCredential: boolean;
  };
}

export function loadEnvConfig(): AppEnvConfig {
  const port = Number.parseInt(process.env.PORT ?? '3001', 10);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error('La variable de entorno PORT debe ser un número positivo válido.');
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('La variable de entorno DATABASE_URL es obligatoria.');
  }

  const corsRaw =
    process.env.CORS_ORIGINS ??
    process.env.CORS_ORIGIN ??
    'http://localhost:3000';
  const corsOrigins = corsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port,
    corsOrigins,
    databaseUrl,
    azureMl: {
      clasificacionUrl: process.env.AZURE_ML_CLASIFICACION_URL?.trim() ?? '',
      clasificacionKey: process.env.AZURE_ML_CLASIFICACION_KEY?.trim() ?? '',
      regresionUrl: process.env.AZURE_ML_REGRESION_URL?.trim() ?? '',
      regresionKey: process.env.AZURE_ML_REGRESION_KEY?.trim() ?? '',
      timeoutMs: Number.parseInt(process.env.AZURE_ML_TIMEOUT_MS ?? '8000', 10),
    },
    foundry: {
      projectEndpoint:
        process.env.FOUNDRY_PROJECT_ENDPOINT?.trim() ??
        'https://asistente-jys-resource.services.ai.azure.com/api/projects/asistente-jys',
      apiKey: process.env.FOUNDRY_API_KEY?.trim() ?? '',
      apiVersion: process.env.FOUNDRY_API_VERSION?.trim() ?? '2025-03-01-preview',
      modelPlanificacion:
        process.env.FOUNDRY_MODEL_PLANIFICACION?.trim() ?? 'gpt-5-mini',
      modelRrhh: process.env.FOUNDRY_MODEL_RRHH?.trim() ?? 'gpt-4.1-mini',
      modelSoporte: process.env.FOUNDRY_MODEL_SOPORTE?.trim() ?? 'gpt-4.1-mini',
      agentName: process.env.FOUNDRY_AGENT_NAME?.trim() ?? 'asistente-jys',
      useDefaultCredential:
        (process.env.FOUNDRY_USE_DEFAULT_CREDENTIAL ?? 'false').toLowerCase() ===
        'true',
    },
  };
}
