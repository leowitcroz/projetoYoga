import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { SemPromessaDeSaude } from './texto-sem-promessa.js';

/** Os mesmos slugs do perfil (ONB-05), mais `geral` para quem não tem perfil. */
export const DOSHAS = ['vata', 'pitta', 'kapha', 'geral'];

/** Criar ou editar uma orientação ayurvédica pelo painel (ADM-07). */
export class OrientacaoDto {
  @IsIn(DOSHAS)
  dosha!: string;

  @IsString()
  @Length(3, 120)
  @SemPromessaDeSaude()
  titulo!: string;

  /** O texto curto do cartão. */
  @IsString()
  @Length(10, 400)
  @SemPromessaDeSaude()
  resumo!: string;

  /// AYU-002: a leitura tradicional e a observação científica em campos
  /// separados. Misturadas, a tradição passaria por ciência.
  @IsString()
  @Length(10, 4000)
  @SemPromessaDeSaude()
  tradicao!: string;

  @IsOptional()
  @IsString()
  @Length(0, 4000)
  @SemPromessaDeSaude()
  fisiologia?: string;

  /** De 2 a 4 ações para aplicar no dia. */
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(4)
  @IsString({ each: true })
  @Length(1, 200, { each: true })
  @SemPromessaDeSaude()
  acoes!: string[];

  @IsOptional()
  @IsString()
  @Length(0, 500)
  imagemUrl?: string;

  /** `false` tira do rodízio o que já está publicado, sem recomeçar o fluxo. */
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
