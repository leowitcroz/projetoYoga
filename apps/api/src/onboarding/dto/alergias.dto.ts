import { ArrayMaxSize, IsArray, IsIn } from 'class-validator';

/**
 * Alergias e intolerâncias alimentares (ONB-06, COZ-01).
 *
 * Lista fechada de propósito: é ela que casa com os alérgenos marcados nas
 * receitas. Texto livre aqui significaria "glúten", "gluten" e "GLUTEN" como
 * três coisas diferentes, e uma receita com trigo escapando do filtro.
 */
export const ALERGIAS = [
  'gluten',
  'lactose',
  'oleaginosas',
  'amendoim',
  'soja',
  'ovo',
  'frutos-do-mar',
  'gergelim',
];

export class AlergiasDto {
  /** Lista vazia é resposta válida: quer dizer "não tenho alergia". */
  @IsArray()
  @ArrayMaxSize(ALERGIAS.length)
  @IsIn(ALERGIAS, { each: true })
  alergias!: string[];
}
