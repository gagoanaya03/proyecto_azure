import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class CatalogsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAllCatalogs() {
    const [areas, proyectos, practicantes] = await Promise.all([
      this.prisma.area.findMany({ orderBy: { nombre: 'asc' } }),
      this.prisma.proyecto.findMany({ orderBy: { codigo: 'asc' } }),
      this.prisma.practicante.findMany({
        include: { area: { select: { id: true, nombre: true } } },
        orderBy: { codigo: 'asc' },
      }),
    ]);

    return { areas, proyectos, practicantes };
  }
}
