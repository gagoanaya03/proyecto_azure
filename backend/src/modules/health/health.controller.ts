import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { loadEnvConfig } from '../../config/env.config';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    const config = loadEnvConfig();
    let dbStatus: 'ok' | 'error' = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'error';
    }

    return {
      status: dbStatus === 'ok' ? 'ok' : 'degraded',
      service: 'jys-predictivo-backend',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      integrations: {
        azureMlClasificacionConfigured: Boolean(
          config.azureMl.clasificacionUrl && config.azureMl.clasificacionKey,
        ),
        azureMlRegresionConfigured: Boolean(
          config.azureMl.regresionUrl && config.azureMl.regresionKey,
        ),
        foundryEndpointConfigured: Boolean(config.foundry.projectEndpoint),
        foundryAuthConfigured: Boolean(
          config.foundry.apiKey || config.foundry.useDefaultCredential,
        ),
      },
    };
  }
}
