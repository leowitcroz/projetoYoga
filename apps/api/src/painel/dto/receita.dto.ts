import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { ALERGIAS } from '../../onboarding/dto/alergias.dto.js';
import { SemPromessaDeSaude } from './texto-sem-promessa.js';

/**
 * Alérgenos que uma receita pode declarar (COZ-01).
 *
 * É a lista do onboarding mais `mel`, que as receitas do acervo já marcam.
 * Precisa ser o mesmo vocabulário dos dois lados: é o que faz a receita com
 * trigo sumir de quem marcou glúten.
 *
 * **Pendência conhecida:** `mel` não está entre as alergias que o onboarding
 * oferece (ONB-06), então uma receita marcada com `mel` hoje não some de
 * ninguém. O conserto é do lado do cadastro, não daqui.
 */
export const ALERGENOS_DE_RECEITA = [...ALERGIAS, 'mel'];

export const DIFICULDADES = ['facil', 'medio', 'dificil'];

/** Criar ou editar uma receita pelo painel (ADM-07). */
export class ReceitaDto {
  @IsString()
  @Length(3, 120)
  @SemPromessaDeSaude()
  titulo!: string;

  @IsOptional()
  @IsString()
  @Length(0, 160)
  @SemPromessaDeSaude()
  subtitulo?: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  imagemUrl?: string;

  @IsInt()
  @Min(1)
  @Max(480)
  tempoMin!: number;

  @IsIn(DIFICULDADES)
  dificuldade!: string;

  /** A frase curta da etiqueta: "Equilíbrio e energia", "Digestão e leveza". */
  @IsOptional()
  @IsString()
  @Length(0, 40)
  @SemPromessaDeSaude()
  destaqueTag?: string;

  @IsString()
  @Length(1, 60)
  categoriaId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @Length(1, 200, { each: true })
  ingredientes!: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @Length(1, 500, { each: true })
  @SemPromessaDeSaude()
  preparo!: string[];

  /// COZ-02: os dois saberes em campos separados, nunca num texto só.
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  @SemPromessaDeSaude()
  nutricao?: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  @SemPromessaDeSaude()
  ayurveda?: string;

  @IsArray()
  @ArrayMaxSize(ALERGENOS_DE_RECEITA.length)
  @IsIn(ALERGENOS_DE_RECEITA, { each: true })
  alergenos!: string[];

  @IsOptional()
  @IsBoolean()
  destaqueHoje?: boolean;

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  objetivoIds!: string[];
}
