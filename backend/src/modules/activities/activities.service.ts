import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AREAS_OPERATIVAS,
  isValidTipoActividadForArea,
  PredictorPayload,
} from '../../config/domain-catalog';
import { AppError } from '../../shared/errors/app-error';
import { PredictionsService } from '../predictions/predictions.service';
import { ActivitiesRepository } from './activities.repository';
import { CreateActivityDto } from './dto/create-activity.dto';
import { QueryActivitiesDto } from './dto/query-activities.dto';

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly repository: ActivitiesRepository,
    private readonly predictionsService: PredictionsService,
  ) {}

  async create(dto: CreateActivityDto) {
    if (!isValidTipoActividadForArea(dto.area, dto.tipo_actividad)) {
      throw new AppError(
        `El tipo de actividad "${dto.tipo_actividad}" no corresponde al catálogo válido del área "${dto.area}".`,
        400,
        'INVALID_ACTIVITY_TYPE',
      );
    }

    const [areaRecord, proyecto, practicante] = await Promise.all([
      this.repository.findAreaByName(dto.area),
      this.repository.findProyectoById(dto.proyectoId),
      this.repository.findPracticanteById(dto.practicanteId),
    ]);

    if (!areaRecord) {
      throw new AppError(
        `El área "${dto.area}" no existe en el catálogo registrado.`,
        400,
        'AREA_NOT_FOUND',
      );
    }
    if (!proyecto) {
      throw new AppError(
        'El proyecto seleccionado no existe.',
        400,
        'PROJECT_NOT_FOUND',
      );
    }
    if (!practicante) {
      throw new AppError(
        'El practicante seleccionado no existe.',
        400,
        'INTERN_NOT_FOUND',
      );
    }

    const codigo = await this.repository.getNextActivityCode();
    const now = new Date();
    const estimatedWorkDays = Math.max(
      1,
      Math.ceil(dto.plazo_horas / Math.max(1, dto.disponibilidad_horas_dia)),
    );
    const fechaLimite = dto.fechaLimite
      ? new Date(dto.fechaLimite)
      : new Date(now.getTime() + estimatedWorkDays * 24 * 60 * 60 * 1000);

    const created = await this.repository.create({
      codigo,
      titulo: dto.titulo.trim(),
      fechaAsignacion: now,
      fechaLimite,
      estado: 'Pendiente',
      area: dto.area,
      tipo_actividad: dto.tipo_actividad,
      complejidad: dto.complejidad,
      esfuerzo_estimado_horas: dto.esfuerzo_estimado_horas,
      plazo_horas: dto.plazo_horas,
      carga_trabajo_horas: dto.carga_trabajo_horas,
      disponibilidad_horas_dia: dto.disponibilidad_horas_dia,
      dependencias_pendientes: dto.dependencias_pendientes,
      proyecto: { connect: { id: proyecto.id } },
      practicante: { connect: { id: practicante.id } },
      areaRef: { connect: { id: areaRecord.id } },
    });

    const shouldPredict = dto.autoPredict !== false;
    let ultimaPrediccion = null;

    if (shouldPredict) {
      const predictors: PredictorPayload = {
        area: dto.area,
        tipo_actividad: dto.tipo_actividad,
        complejidad: dto.complejidad,
        esfuerzo_estimado_horas: dto.esfuerzo_estimado_horas,
        plazo_horas: dto.plazo_horas,
        carga_trabajo_horas: dto.carga_trabajo_horas,
        disponibilidad_horas_dia: dto.disponibilidad_horas_dia,
        dependencias_pendientes: dto.dependencias_pendientes,
      };
      ultimaPrediccion =
        await this.predictionsService.runDualInferenceForPredictors(
          predictors,
          created.id,
        );
    }

    return {
      ...created,
      ultimaPrediccion,
    };
  }

  async findAll(query: QueryActivitiesDto) {
    const where: Prisma.ActividadWhereInput = {};

    if (query.area) {
      where.area = query.area;
    }
    if (query.complejidad) {
      where.complejidad = query.complejidad;
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { codigo: { contains: term, mode: 'insensitive' } },
        { titulo: { contains: term, mode: 'insensitive' } },
        { tipo_actividad: { contains: term, mode: 'insensitive' } },
      ];
    }

    const records = await this.repository.findAll(where);

    let items = records.map((item) => {
      const ultimaPrediccion = item.predicciones[0] ?? null;
      return {
        id: item.id,
        codigo: item.codigo,
        titulo: item.titulo,
        estado: item.estado,
        fechaAsignacion: item.fechaAsignacion,
        fechaLimite: item.fechaLimite,
        proyecto: item.proyecto,
        practicante: item.practicante,
        area: item.area,
        tipo_actividad: item.tipo_actividad,
        complejidad: item.complejidad,
        esfuerzo_estimado_horas: item.esfuerzo_estimado_horas,
        plazo_horas: item.plazo_horas,
        carga_trabajo_horas: item.carga_trabajo_horas,
        disponibilidad_horas_dia: item.disponibilidad_horas_dia,
        dependencias_pendientes: item.dependencias_pendientes,
        ultimaPrediccion,
      };
    });

    if (query.riesgo === '0' || query.riesgo === '1') {
      const targetRisk = Number.parseInt(query.riesgo, 10);
      items = items.filter(
        (item) => item.ultimaPrediccion?.incumple_plazo === targetRisk,
      );
    }

    switch (query.sortBy) {
      case 'riesgo_desc':
        items.sort(
          (a, b) =>
            (b.ultimaPrediccion?.probabilidad_incumplimiento ?? -1) -
            (a.ultimaPrediccion?.probabilidad_incumplimiento ?? -1),
        );
        break;
      case 'esfuerzo_desc':
        items.sort(
          (a, b) =>
            (b.ultimaPrediccion?.esfuerzo_predicho_horas ?? -1) -
            (a.ultimaPrediccion?.esfuerzo_predicho_horas ?? -1),
        );
        break;
      case 'codigo_asc':
        items.sort((a, b) => a.codigo.localeCompare(b.codigo));
        break;
      case 'fecha_desc':
      default:
        break;
    }

    // Cálculo de KPIs consolidados sobre el universo filtrado
    const total = items.length;
    const altoRiesgo = items.filter(
      (i) => i.ultimaPrediccion?.incumple_plazo === 1,
    ).length;
    const promedioEstimado =
      total > 0
        ? Number(
            (
              items.reduce((acc, i) => acc + i.esfuerzo_estimado_horas, 0) /
              total
            ).toFixed(2),
          )
        : 0;
    const withPredictions = items.filter((i) => i.ultimaPrediccion !== null);
    const promedioPredicho =
      withPredictions.length > 0
        ? Number(
            (
              withPredictions.reduce(
                (acc, i) =>
                  acc + (i.ultimaPrediccion?.esfuerzo_predicho_horas ?? 0),
                0,
              ) / withPredictions.length
            ).toFixed(2),
          )
        : 0;

    const distribucionPorArea = AREAS_OPERATIVAS.map((area) => {
      const areaItems = items.filter((i) => i.area === area);
      return {
        area,
        total: areaItems.length,
        altoRiesgo: areaItems.filter(
          (i) => i.ultimaPrediccion?.incumple_plazo === 1,
        ).length,
      };
    });

    return {
      kpis: {
        totalActividades: total,
        actividadesAltoRiesgo: altoRiesgo,
        actividadesEnPlazo: total - altoRiesgo,
        promedioEsfuerzoEstimado: promedioEstimado,
        promedioEsfuerzoPredicho: promedioPredicho,
        distribucionPorArea,
      },
      items,
    };
  }

  async findOne(idOrCode: string) {
    const activity = await this.repository.findByIdOrCode(idOrCode);
    if (!activity) {
      throw new AppError(
        `No se encontró ninguna actividad con identificador "${idOrCode}".`,
        404,
        'ACTIVITY_NOT_FOUND',
      );
    }

    return {
      ...activity,
      ultimaPrediccion: activity.predicciones[0] ?? null,
    };
  }
}
