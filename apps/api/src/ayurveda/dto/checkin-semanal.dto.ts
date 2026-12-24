import { ArrayMaxSize, IsArray, IsIn, Matches } from 'class-validator';

export const APETITES = ['irregular', 'normal', 'intensa'];
export const INTESTINOS = ['ressecado', 'normal', 'solto'];

/**
 * Os sinais que o questionário semanal oferece.
 *
 * Lista fechada, e curta: são os dois que o motor sabe ler (AYU-004 e
 * AYU-005). Oferecer uma opção que não muda nada seria perguntar por
 * perguntar.
 */
export const SINAIS_SEMANAIS = ['calor', 'azia'];

/**
 * O check-in semanal de Ayurveda (AYV-02).
 *
 * O `dia` é o do aparelho (CHK-02) e é dele que sai a semana: quem responde
 * às 23h de domingo em Manaus está falando daquela semana, não da seguinte.
 *
 * Sono e energia não são perguntados aqui — o check-in diário já os tem.
 */
export class CheckinSemanalDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dia deve estar no formato AAAA-MM-DD' })
  dia!: string;

  @IsIn(APETITES)
  apetite!: string;

  @IsIn(INTESTINOS)
  intestino!: string;

  /** Lista vazia é resposta válida: quer dizer "nenhum destes". */
  @IsArray()
  @ArrayMaxSize(SINAIS_SEMANAIS.length)
  @IsIn(SINAIS_SEMANAIS, { each: true })
  sinais!: string[];
}
