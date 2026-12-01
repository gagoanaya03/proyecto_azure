import { Module } from '@nestjs/common';
import { AzureMlClient } from './azure-ml.client';
import { LocalFallbackEngine } from './local-fallback.engine';
import { PredictionsController } from './predictions.controller';
import { PredictionsRepository } from './predictions.repository';
import { PredictionsService } from './predictions.service';

@Module({
  controllers: [PredictionsController],
  providers: [
    LocalFallbackEngine,
    AzureMlClient,
    PredictionsRepository,
    PredictionsService,
  ],
  exports: [PredictionsService, LocalFallbackEngine],
})
export class PredictionsModule {}
