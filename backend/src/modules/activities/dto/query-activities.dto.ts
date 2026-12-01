import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  AREAS_OPERATIVAS,
  NIVELES_COMPLEJIDAD,
} from '../../../config/domain-catalog';

export class QueryActivitiesDto {
  @IsOptional()
  @IsIn(AREAS_OPERATIVAS, {
    message: `Filtro de área inválido. Valores permitidos: ${AREAS_OPERATIVAS.join(', ')}`,
  })
  area?: string;

  @IsOptional()
  @IsIn(NIVELES_COMPLEJIDAD, {
    message: `Filtro de complejidad inválido. Valores permitidos: ${NIVELES_COMPLEJIDAD.join(', ')}`,
  })
  complejidad?: string;

  @IsOptional()
  @IsIn(['0', '1'], { message: 'riesgo debe ser 0 (cumple) o 1 (incumple).' })
  riesgo?: '0' | '1';

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(['fecha_desc', 'riesgo_desc', 'esfuerzo_desc', 'codigo_asc'])
  sortBy?: 'fecha_desc' | 'riesgo_desc' | 'esfuerzo_desc' | 'codigo_asc';
}
