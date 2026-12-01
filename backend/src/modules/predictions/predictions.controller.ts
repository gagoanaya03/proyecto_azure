import { Body, Controller, Post } from '@nestjs/common';
import { CreatePredictionDto } from './dto/create-prediction.dto';
import { PredictionsService } from './predictions.service';

@Controller('predictions')
export class PredictionsController {
  constructor(private readonly predictionsService: PredictionsService) {}

  @Post()
  async create(@Body() dto: CreatePredictionDto) {
    return this.predictionsService.executePrediction(dto);
  }
}
