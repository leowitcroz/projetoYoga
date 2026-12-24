import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ALERGIAS } from '../../onboarding/dto/alergias.dto.js';
import { LembretesDto } from '../../onboarding/dto/lembretes.dto.js';

/** Respostas dos passos 1, 2, 4 e 5 (ONB-01, ONB-02, ONB-05, ONB-06). */
export class RespostasOnboardingDto {
  @IsOptional()
  @IsString()
  @Length(1, 60)
  objetivoPrincipal?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(2)
  @IsString({ each: true })
  objetivosSecundarios?: string[];

  /** Área do Yoga => nível (Nunca, Básico, Regular, Experiente). */
  @IsOptional()
  @IsObject()
  experiencia?: Record<string, string>;

  @IsOptional()
  @IsString()
  @Length(1, 30)
  constituicao?: string;

  @IsOptional()
  @IsString()
  @Length(1, 30)
  estadoAtual?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  estilos?: string[];

  /**
   * Alergias e intolerâncias (ONB-06, COZ-01).
   *
   * Vem do passo opcional do cadastro. Lista vazia com `alergiasRespondido`
   * quer dizer "não tenho"; sem o segundo campo, quer dizer que a pessoa
   * pulou — e o app pode perguntar de novo depois.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsIn(ALERGIAS, { each: true })
  alergias?: string[];

  @IsOptional()
  @IsBoolean()
  alergiasRespondido?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  temas?: string[];

  @IsOptional()
  @IsString()
  @Length(1, 30)
  horarioPreferido?: string;

  /**
   * Meta semanal de sessões (JOR-002, EU-04).
   *
   * Começa em 1: uma prática por semana é meta legítima, e recusá-la seria
   * dizer a quem tem uma hora por semana que o app não serve para ela.
   */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  frequenciaDesejada?: number;

  /** Lembretes de prática (NOT-01, EU-06). */
  @IsOptional()
  @ValidateNested()
  @Type(() => LembretesDto)
  lembretes?: LembretesDto;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  passoConcluido?: number;
}

/** Passo 3 — saúde (ONB-04). Só é gravado com consentimento de saúde. */
export class RespostasSaudeDto {
  @IsArray()
  @IsString({ each: true })
  condicoes!: string[];

  @IsOptional()
  @IsString()
  @Length(0, 500)
  observacoes?: string;
}

export class RegistroDto {
  @IsString()
  @Length(3, 120)
  nome!: string;

  @IsEmail({}, { message: 'E-mail inválido' })
  email!: string;

  @Matches(/^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/, { message: 'Telefone inválido' })
  telefone!: string;

  @IsString()
  @MinLength(8, { message: 'A senha precisa de pelo menos 8 caracteres' })
  senha!: string;

  /** Aceite da política de privacidade (PRIV-01). Sem ele não há cadastro. */
  @IsBoolean()
  @IsIn([true], { message: 'É preciso aceitar a política de privacidade' })
  aceitePrivacidade!: boolean;

  /** Consentimento separado para dados de saúde (ONB-03). */
  @IsOptional()
  @IsBoolean()
  aceiteSaude?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => RespostasOnboardingDto)
  onboarding?: RespostasOnboardingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => RespostasSaudeDto)
  saude?: RespostasSaudeDto;
}
