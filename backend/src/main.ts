import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { loadEnvConfig } from './config/env.config';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const env = loadEnvConfig();

  const app = await NestFactory.create(AppModule);

  // Seguridad HTTP (cabeceras seguras)
  app.use(helmet());

  // CORS parametrizable por variable de entorno (listo para Azure App Service / Container Apps)
  app.enableCors({
    origin: env.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Validación estricta de esquemas y prevención de fuga de datos (rechaza campos no declarados)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Manejo centralizado de errores operacionales y no controlados sin exponer secretos
  app.useGlobalFilters(new AllExceptionsFilter());

  // Habilitar apagado ordenado para contenedores / Azure
  app.enableShutdownHooks();

  await app.listen(env.port, '0.0.0.0');
  logger.log(
    `Backend NestJS de J&S Periféricos S.A.C. activo en http://localhost:${env.port} (${env.nodeEnv})`,
  );
}

process.on('unhandledRejection', (reason: unknown) => {
  const logger = new Logger('Process');
  logger.error(`Unhandled Rejection detectado: ${String(reason)}`);
});

bootstrap();
