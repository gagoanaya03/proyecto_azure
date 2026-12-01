import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class PredictionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createPrediction(data: {
    actividadId: string;
    incumple_plazo: number;
    probabilidad_incumplimiento: number;
    esfuerzo_predicho_horas: number;
    origen_inferencia: string;
    origen_clasificacion: string;
    origen_regresion: string;
  }) {
    return this.prisma.prediccion.create({ data });
  }

  async findActivityByIdOrCode(idOrCode: string) {
    return this.prisma.actividad.findFirst({
      where: {
        OR: [{ id: idOrCode }, { codigo: idOrCode.toUpperCase() }],
      },
    });
  }
}
