import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { ExperimentsService } from '../experiments/experiments.service';

export interface ActivityToolResult {
  encontrado: boolean;
  codigo_solicitado?: string;
  mensaje?: string;
  actividad?: {
    id: string;
    codigo: string;
    titulo: string;
    estado: string;
    proyecto: string;
    practicante_codigo: string;
    area: string;
    tipo_actividad: string;
    complejidad: string;
    esfuerzo_estimado_horas: number;
    plazo_horas: number;
    carga_trabajo_horas: number;
    disponibilidad_horas_dia: number;
    dependencias_pendientes: number;
    prediccion: {
      incumple_plazo: number;
      probabilidad_incumplimiento: number;
      esfuerzo_predicho_horas: number;
      origen_inferencia: string;
      fecha_prediccion: Date;
    } | null;
  };
}

/**
 * Herramientas estrictamente de SOLO LECTURA expuestas al asistente IA.
 * Prohibido realizar INSERT, UPDATE o DELETE sobre PostgreSQL.
 */
@Injectable()
export class ChatToolsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly experimentsService: ExperimentsService,
  ) {}

  async consultarActividadPorId(
    codigoOId: string,
  ): Promise<ActivityToolResult> {
    const clean = codigoOId.trim();
    const record = await this.prisma.actividad.findFirst({
      where: {
        OR: [{ id: clean }, { codigo: clean.toUpperCase() }],
      },
      include: {
        proyecto: { select: { nombre: true, codigo: true } },
        practicante: { select: { codigo: true, nombre: true, githubUser: true } },
        predicciones: {
          orderBy: { fecha_prediccion: 'desc' },
          take: 1,
        },
      },
    });

    if (!record) {
      return {
        encontrado: false,
        codigo_solicitado: clean,
        mensaje: `El código "${clean}" no existe en los registros actuales de actividades.`,
      };
    }

    const latest = record.predicciones[0] ?? null;

    return {
      encontrado: true,
      actividad: {
        id: record.id,
        codigo: record.codigo,
        titulo: record.titulo,
        estado: record.estado,
        proyecto: `${record.proyecto.codigo} - ${record.proyecto.nombre}`,
        practicante_codigo: record.practicante.codigo,
        area: record.area,
        tipo_actividad: record.tipo_actividad,
        complejidad: record.complejidad,
        esfuerzo_estimado_horas: record.esfuerzo_estimado_horas,
        plazo_horas: record.plazo_horas,
        carga_trabajo_horas: record.carga_trabajo_horas,
        disponibilidad_horas_dia: record.disponibilidad_horas_dia,
        dependencias_pendientes: record.dependencias_pendientes,
        prediccion: latest
          ? {
              incumple_plazo: latest.incumple_plazo,
              probabilidad_incumplimiento: latest.probabilidad_incumplimiento,
              esfuerzo_predicho_horas: latest.esfuerzo_predicho_horas,
              origen_inferencia: latest.origen_inferencia,
              fecha_prediccion: latest.fecha_prediccion,
            }
          : null,
      },
    };
  }

  async listarActividadesAltoRiesgo(area?: string) {
    const records = await this.prisma.actividad.findMany({
      where: area ? { area } : undefined,
      include: {
        proyecto: { select: { nombre: true } },
        predicciones: {
          orderBy: { fecha_prediccion: 'desc' },
          take: 1,
        },
      },
    });

    const highRisk = records
      .filter((r) => r.predicciones[0]?.incumple_plazo === 1)
      .sort(
        (a, b) =>
          (b.predicciones[0]?.probabilidad_incumplimiento ?? 0) -
          (a.predicciones[0]?.probabilidad_incumplimiento ?? 0),
      )
      .map((r) => ({
        codigo: r.codigo,
        titulo: r.titulo,
        area: r.area,
        complejidad: r.complejidad,
        esfuerzo_estimado_horas: r.esfuerzo_estimado_horas,
        plazo_horas: r.plazo_horas,
        carga_trabajo_horas: r.carga_trabajo_horas,
        disponibilidad_horas_dia: r.disponibilidad_horas_dia,
        dependencias_pendientes: r.dependencias_pendientes,
        probabilidad_incumplimiento:
          r.predicciones[0]?.probabilidad_incumplimiento ?? 0,
        esfuerzo_predicho_horas:
          r.predicciones[0]?.esfuerzo_predicho_horas ?? 0,
      }));

    return {
      area_filtrada: area ?? 'Todas',
      total_alto_riesgo: highRisk.length,
      actividades: highRisk,
    };
  }

  async consultarActividadesPorPracticante(query: string) {
    const clean = query.trim();
    const withAt = clean.startsWith('@') ? clean : `@${clean}`;
    const withoutAt = clean.replace(/^@/, '');

    const practicante = await this.prisma.practicante.findFirst({
      where: {
        OR: [
          { codigo: clean },
          { githubUser: { equals: withAt, mode: 'insensitive' } },
          { githubUser: { equals: withoutAt, mode: 'insensitive' } },
        ],
      },
      include: {
        area: { select: { nombre: true } },
        actividades: {
          include: {
            proyecto: { select: { codigo: true, nombre: true } },
            predicciones: { orderBy: { fecha_prediccion: 'desc' }, take: 1 },
          },
        },
      },
    });

    if (!practicante) {
      return {
        encontrado: false,
        consulta: clean,
        mensaje: `No se encontró ningún practicante registrado con ID SENATI o usuario GitHub "${clean}".`,
      };
    }

    const actividades = practicante.actividades
      .map((a) => {
        const latest = a.predicciones[0] ?? null;
        return {
          id: a.id,
          codigo: a.codigo,
          titulo: a.titulo,
          area: a.area,
          complejidad: a.complejidad,
          esfuerzo_estimado_horas: a.esfuerzo_estimado_horas,
          plazo_horas: a.plazo_horas,
          carga_trabajo_horas: a.carga_trabajo_horas,
          disponibilidad_horas_dia: a.disponibilidad_horas_dia,
          dependencias_pendientes: a.dependencias_pendientes,
          incumple_plazo: latest?.incumple_plazo ?? 0,
          probabilidad_incumplimiento: latest?.probabilidad_incumplimiento ?? 0,
          esfuerzo_predicho_horas:
            latest?.esfuerzo_predicho_horas ?? a.esfuerzo_estimado_horas,
        };
      })
      .sort(
        (a, b) => b.probabilidad_incumplimiento - a.probabilidad_incumplimiento,
      );

    return {
      encontrado: true,
      practicante: {
        codigo: practicante.codigo,
        nombre: practicante.nombre,
        cicloAcademico: practicante.cicloAcademico,
        githubUser: practicante.githubUser,
        area: practicante.area.nombre,
      },
      actividades,
    };
  }

  async listarIntegrantesPorArea(area?: string) {
    const practicantes = await this.prisma.practicante.findMany({
      where: area ? { area: { nombre: area } } : undefined,
      orderBy: [{ area: { nombre: 'asc' } }, { codigo: 'asc' }],
      include: {
        area: { select: { nombre: true } },
        actividades: {
          include: {
            predicciones: { orderBy: { fecha_prediccion: 'desc' }, take: 1 },
          },
        },
      },
    });

    return {
      area_filtrada: area ?? 'Todas las áreas',
      total_integrantes: practicantes.length,
      integrantes: practicantes.map((p) => {
        const acts = p.actividades.map((a) => {
          const latest = a.predicciones[0] ?? null;
          return {
            id: a.id,
            codigo: a.codigo,
            titulo: a.titulo,
            plazo_horas: a.plazo_horas,
            carga_trabajo_horas: a.carga_trabajo_horas,
            disponibilidad_horas_dia: a.disponibilidad_horas_dia,
            dependencias_pendientes: a.dependencias_pendientes,
            incumple_plazo: latest?.incumple_plazo ?? 0,
            probabilidad_incumplimiento: latest?.probabilidad_incumplimiento ?? 0,
            esfuerzo_predicho_horas:
              latest?.esfuerzo_predicho_horas ?? a.esfuerzo_estimado_horas,
          };
        });
        const disp =
          acts[0]?.disponibilidad_horas_dia ??
          (p.cicloAcademico.includes('4') ? 4 : p.cicloAcademico.includes('5') ? 5 : 6);
        return {
          codigo: p.codigo,
          nombre: p.nombre,
          cicloAcademico: p.cicloAcademico,
          githubUser: p.githubUser,
          area: p.area.nombre,
          disponibilidad_horas_dia: disp,
          actividades: acts,
        };
      }),
    };
  }

  obtenerMetricasModelos() {
    const summary = this.experimentsService.getSummary();
    const ganadorClas = summary.clasificacion.comparativaModelos.find(
      (m) => m.tipo === 'Automated ML (Seleccionado)',
    );
    const ganadorReg = summary.regresion.comparativaModelos.find(
      (m) => m.tipo === 'Automated ML (Seleccionado)',
    );

    return {
      particiones: summary.entornoAzureMl.particiones,
      nota_metodologica: summary.entornoAzureMl.declaracionTransparencia,
      clasificacion: {
        modelo: summary.clasificacion.modeloRegistrado,
        dataset: summary.clasificacion.dataset,
        registros: summary.clasificacion.totalRegistros,
        ganador: ganadorClas,
      },
      regresion: {
        modelo: summary.regresion.modeloRegistrado,
        dataset: summary.regresion.dataset,
        registros: summary.regresion.totalRegistros,
        ganador: ganadorReg,
      },
    };
  }

  async consultarTicketSoporte(codigoTicket: string) {
    const clean = codigoTicket.trim().toUpperCase();
    const ticket = await this.prisma.ticketSoporte.findUnique({
      where: { codigo: clean },
    });

    if (!ticket) {
      return {
        encontrado: false,
        codigo_solicitado: clean,
        mensaje: `El ticket "${clean}" no existe en los registros actuales de soporte técnico.`,
      };
    }

    return {
      encontrado: true,
      ticket,
    };
  }
}
