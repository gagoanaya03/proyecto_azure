import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AREAS_OPERATIVAS,
  AreaOperativa,
  NIVELES_COMPLEJIDAD,
  NivelComplejidad,
} from '../../../config/domain-catalog';

export class CreatePredictionDto {
  @IsOptional()
  @IsString()
  actividadId?: string;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @IsIn(AREAS_OPERATIVAS, {
    message: `El área debe ser una de: ${AREAS_OPERATIVAS.join(', ')}`,
  })
  area?: AreaOperativa;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @IsString({ message: 'tipo_actividad es obligatorio.' })
  tipo_actividad?: string;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @IsIn(NIVELES_COMPLEJIDAD, {
    message: `La complejidad debe ser una de: ${NIVELES_COMPLEJIDAD.join(', ')}`,
  })
  complejidad?: NivelComplejidad;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @Type(() => Number)
  @IsNumber({}, { message: 'esfuerzo_estimado_horas debe ser numérico.' })
  @Min(0.1, { message: 'esfuerzo_estimado_horas debe ser mayor que 0.' })
  esfuerzo_estimado_horas?: number;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @Type(() => Number)
  @IsNumber({}, { message: 'plazo_horas debe ser numérico.' })
  @Min(0.5, { message: 'plazo_horas debe ser mayor que 0.' })
  plazo_horas?: number;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @Type(() => Number)
  @IsNumber({}, { message: 'carga_trabajo_horas debe ser numérico.' })
  @Min(0, { message: 'carga_trabajo_horas no puede ser negativo.' })
  carga_trabajo_horas?: number;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @Type(() => Number)
  @IsNumber({}, { message: 'disponibilidad_horas_dia debe ser numérico.' })
  @Min(0.5, { message: 'disponibilidad_horas_dia debe ser al menos 0.5 h/día.' })
  @Max(8, { message: 'disponibilidad_horas_dia no puede superar 8 h/día.' })
  disponibilidad_horas_dia?: number;

  @ValidateIf((o: CreatePredictionDto) => !o.actividadId)
  @Type(() => Number)
  @IsInt({ message: 'dependencias_pendientes debe ser un entero.' })
  @Min(0, { message: 'dependencias_pendientes no puede ser negativo.' })
  dependencias_pendientes?: number;
}
