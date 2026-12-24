import { IsBoolean } from 'class-validator';

/**
 * A resposta à pergunta do EU-03.
 *
 * O campo é obrigatório de propósito: um corpo vazio seria "respondi" sem
 * dizer o quê, e calaria a pergunta por mais 30 dias sem decisão nenhuma.
 */
export class RevisaoDeObjetivoDto {
  @IsBoolean()
  manter!: boolean;
}
