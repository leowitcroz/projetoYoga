import { Type } from 'class-transformer';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

/**
 * O que o player manda a cada salvamento (EDU-07).
 *
 * Os dois campos têm teto. Um vídeo de 24 horas não existe no LIFE, e sem
 * limite um cliente qualquer poderia gravar números absurdos que depois
 * apareceriam como barra de progresso na tela de outra pessoa do mesmo
 * aparelho. O teto é generoso de propósito: corta o absurdo, não o uso.
 */
const UM_DIA_EM_SEGUNDOS = 86_400;

export class ProgressoDeVideoDto {
  /** Onde o player está agora, em segundos. */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(UM_DIA_EM_SEGUNDOS)
  segundos!: number;

  /**
   * A duração que o player mediu, em segundos.
   *
   * Zero é resposta válida: significa "ainda não sei", e é o que o navegador
   * informa antes de os metadados do vídeo chegarem. A regra dos 90% trata
   * disso.
   */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(UM_DIA_EM_SEGUNDOS)
  duracao!: number;
}
