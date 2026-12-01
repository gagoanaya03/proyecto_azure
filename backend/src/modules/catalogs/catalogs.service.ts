import { Injectable } from '@nestjs/common';
import {
  AREAS_OPERATIVAS,
  NIVELES_COMPLEJIDAD,
  TIPOS_ACTIVIDAD_POR_AREA,
} from '../../config/domain-catalog';
import { CatalogsRepository } from './catalogs.repository';

@Injectable()
export class CatalogsService {
  constructor(private readonly repository: CatalogsRepository) {}

  async getCatalogs() {
    const dbCatalogs = await this.repository.findAllCatalogs();
    return {
      ...dbCatalogs,
      dominio: {
        areas: AREAS_OPERATIVAS,
        complejidades: NIVELES_COMPLEJIDAD,
        tiposActividadPorArea: TIPOS_ACTIVIDAD_POR_AREA,
      },
    };
  }
}
