import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export const AGENT_TYPES = ['planificacion'] as const;
export type AgentType = (typeof AGENT_TYPES)[number];

export class ChatRequestDto {
  @IsString({ message: 'El mensaje debe ser texto.' })
  @IsNotEmpty({ message: 'El mensaje no puede estar vacío.' })
  @MaxLength(2000, { message: 'El mensaje no debe superar 2000 caracteres.' })
  message!: string;

  @IsOptional()
  @IsString()
  previous_response_id?: string;

  @IsOptional()
  @IsString()
  session_id?: string;

  @IsOptional()
  @IsString()
  actividadId?: string;

  @IsOptional()
  @IsIn(AGENT_TYPES, {
    message: `agentType debe ser uno de: ${AGENT_TYPES.join(', ')}`,
  })
  agentType?: AgentType;
}
