import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class ActivitiesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAreaByName(nombre: string) {
    return this.prisma.area.findUnique({ where: { nombre } });
  }

  async findProyectoById(id: string) {
    return this.prisma.proyecto.findUnique({ where: { id } });
  }

  async findPracticanteById(id: string) {
    return this.prisma.practicante.findUnique({ where: { id } });
  }

  async getNextActivityCode(): Promise<string> {
    const existing = await this.prisma.actividad.findMany({
      select: { codigo: true },
    });

    let maxNum = 100;
    for (const item of existing) {
      const match = /^ACT-(\d+)$/i.exec(item.codigo);
      if (match) {
        const parsed = Number.parseInt(match[1], 10);
        if (parsed > maxNum) maxNum = parsed;
      }
    }

    return `ACT-${maxNum + 1}`;
  }

  async create(data: Prisma.ActividadCreateInput) {
    return this.prisma.actividad.create({
      data,
      include: {
        proyecto: true,
        practicante: true,
        predicciones: {
          orderBy: { fecha_prediccion: 'desc' },
          take: 1,
        },
      },
    });
  }

  async findAll(where: Prisma.ActividadWhereInput) {
    return this.prisma.actividad.findMany({
      where,
      include: {
        proyecto: { select: { id: true, codigo: true, nombre: true } },
        practicante: {
          select: { id: true, codigo: true, nombre: true, cicloAcademico: true },
        },
        predicciones: {
          orderBy: { fecha_prediccion: 'desc' },
          take: 1,
        },
      },
      orderBy: { fechaAsignacion: 'desc' },
    });
  }

  async findByIdOrCode(idOrCode: string) {
    return this.prisma.actividad.findFirst({
      where: {
        OR: [{ id: idOrCode }, { codigo: idOrCode.toUpperCase() }],
      },
      include: {
        proyecto: true,
        practicante: {
          include: { area: { select: { id: true, nombre: true } } },
        },
        predicciones: {
          orderBy: { fecha_prediccion: 'desc' },
        },
      },
    });
  }
}
