import { Type } from 'class-transformer';
import { IsEmpty, IsInt, IsNumber, IsOptional, Max, Min, ValidateNested } from 'class-validator';

/**
 * Os pesos do ranking (aba 05 da Matriz). Somam 100.
 *
 * `@IsInt()` não é preciosismo: `30.5` passaria na conferência da soma e
 * deixaria o painel mostrando um número que ninguém digitou. `@Min(0)` recusa
 * peso negativo, que faria o ranking premiar o contrário do critério mesmo
 * com a soma certa.
 */
export class PesosDoRankingDto {
  @IsOptional() @IsInt() @Min(0) @Max(100) estado?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) objetivoPrincipal?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) objetivosSecundarios?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) perfil?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) ayurveda?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) preferencias?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) historico?: number;
}

/** Os pesos da Cozinha Hoje (aba 08, etapa 9). Também somam 100. */
export class PesosDaCozinhaDto {
  @IsOptional() @IsInt() @Min(0) @Max(100) objetivo?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) digestao?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) ayurveda?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) horario?: number;
}

export class CozinhaDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => PesosDaCozinhaDto)
  pesos?: PesosDaCozinhaDto;
}

export class ModificadoresDto {
  @IsOptional() @IsInt() @Min(-100) @Max(100) continuidade?: number;
  @IsOptional() @IsInt() @Min(-100) @Max(100) repeticaoOntem?: number;
  @IsOptional() @IsInt() @Min(-100) @Max(100) repeticaoTresDias?: number;

  /** Fatia das sugestões secundárias reservada a conteúdo novo (MOT-07). */
  @IsOptional() @IsNumber() @Min(0) @Max(1) fatiaDeDescoberta?: number;
}

export class TempoDto {
  @IsOptional() @IsInt() @Min(0) @Max(60) tolerancia?: number;
  @IsOptional() @IsInt() @Min(5) @Max(180) aberturaAPartirDe?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) penalidadeMaxima?: number;
}

export class AprenderDto {
  @IsOptional() @IsInt() @Min(0) @Max(100) bonusTrilha?: number;
}

export class AyurvedaDto {
  /** MOT-16: quantos sinais concordantes bastam para exibir a leitura. */
  @IsOptional() @IsInt() @Min(1) @Max(5) sinaisParaConfiar?: number;
}

export class JornadaDto {
  @IsOptional() @IsInt() @Min(1) @Max(14) sessoesPadrao?: number;
  @IsOptional() @IsInt() @Min(1) @Max(365) janelaDeRevisaoDias?: number;
}

/**
 * O que o painel pode mudar no motor (ADM-08).
 *
 * Só os números. As listas `seguranca` (SEG-*) e `estado` (EST-*) vêm da
 * Matriz Técnica e **não** entram: deixar o painel reescrever um bloqueio por
 * dor é risco de saúde, e nada no plano pede isso. Elas aparecem aqui com
 * `@IsEmpty()` para que mandá-las dê 400 em vez de ser ignorado em silêncio.
 */
export class PesosDoMotorDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => PesosDoRankingDto)
  pesos?: PesosDoRankingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ModificadoresDto)
  modificadores?: ModificadoresDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TempoDto)
  tempo?: TempoDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AprenderDto)
  aprender?: AprenderDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AyurvedaDto)
  ayurveda?: AyurvedaDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => CozinhaDto)
  cozinha?: CozinhaDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => JornadaDto)
  jornada?: JornadaDto;

  /** Demanda física máxima no modo conservador (MOT-12). */
  @IsOptional() @IsInt() @Min(1) @Max(5) demandaMaximaConservadora?: number;

  /** A partir de quantos dias seguidos com dor o motor avisa (SEG-R03). */
  @IsOptional() @IsInt() @Min(1) @Max(30) diasParaPersistencia?: number;

  @IsEmpty({ message: 'As regras de segurança (SEG-*) não se editam pelo painel' })
  seguranca?: never;

  @IsEmpty({ message: 'As regras de estado (EST-*) não se editam pelo painel' })
  estado?: never;
}
