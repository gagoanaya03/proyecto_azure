import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AREAS_OPERATIVAS,
  AreaOperativa,
  NIVELES_COMPLEJIDAD,
  NivelComplejidad,
} from '../../../config/domain-catalog';

export class CreateActivityDto {
  @IsString({ message: 'El título debe ser un texto.' })
  @IsNotEmpty({ message: 'El título de la actividad es obligatorio.' })
  @MaxLength(180, { message: 'El título no debe superar los 180 caracteres.' })
  titulo!: string;

  @IsString({ message: 'proyectoId es obligatorio.' })
  @IsNotEmpty({ message: 'Debe seleccionar un proyecto.' })
  proyectoId!: string;

  @IsString({ message: 'practicanteId es obligatorio.' })
  @IsNotEmpty({ message: 'Debe seleccionar un practicante asignado.' })
  practicanteId!: string;

  @IsOptional()
  @IsDateString({}, { message: 'fechaLimite debe ser una fecha ISO válida.' })
  fechaLimite?: string;

  // --- 8 predictores canónicos congelados al instante de asignación ---
  @IsIn(AREAS_OPERATIVAS, {
    message: `El área debe ser una de: ${AREAS_OPERATIVAS.join(', ')}`,
  })
  area!: AreaOperativa;

  @IsString({ message: 'tipo_actividad es obligatorio.' })
  @IsNotEmpty({ message: 'tipo_actividad es obligatorio.' })
  tipo_actividad!: string;

  @IsIn(NIVELES_COMPLEJIDAD, {
    message: `La complejidad debe ser una de: ${NIVELES_COMPLEJIDAD.join(', ')}`,
  })
  complejidad!: NivelComplejidad;

  @Type(() => Number)
  @IsNumber({}, { message: 'esfuerzo_estimado_horas debe ser numérico.' })
  @Min(0.1, { message: 'esfuerzo_estimado_horas debe ser mayor que 0.' })
  esfuerzo_estimado_horas!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'plazo_horas debe ser numérico.' })
  @Min(0.5, {
    message: 'plazo_horas debe ser mayor que 0 (horas laborables disponibles).',
  })
  plazo_horas!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'carga_trabajo_horas debe ser numérico.' })
  @Min(0, { message: 'carga_trabajo_horas no puede ser negativo.' })
  carga_trabajo_horas!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'disponibilidad_horas_dia debe ser numérico.' })
  @Min(0.5, { message: 'disponibilidad_horas_dia debe ser al menos 0.5 h/día.' })
  @Max(8, { message: 'disponibilidad_horas_dia no puede superar 8.0 h/día.' })
  disponibilidad_horas_dia!: number;

  @Type(() => Number)
  @IsInt({ message: 'dependencias_pendientes debe ser un número entero.' })
  @Min(0, { message: 'dependencias_pendientes no puede ser negativo.' })
  dependencias_pendientes!: number;

  @IsOptional()
  @IsBoolean()
  autoPredict?: boolean;
}
