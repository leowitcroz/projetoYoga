import type { PraticaRealizada } from '@life/shared';

/**
 * Como se lê o histórico de quem pratica.
 *
 * Mora num módulo só seu porque três arquivos precisam das mesmas duas
 * respostas — `modificadores.ts`, `jornada.ts` e `aprendizado.ts` — e deixar
 * as funções em qualquer um deles punha os outros dois a importar de um
 * vizinho que já importava de volta.
 */

/**
 * Quantos dias separam duas datas AAAA-MM-DD.
 *
 * As duas vêm como texto, e a conta é feita em UTC, porque o fuso não entra
 * nisto: `dia` foi gravado pelo aparelho de quem praticou (CHK-02) e `hoje`
 * é o dia que o aparelho está pedindo. Derivar `hoje` de um `Date` fazia a
 * conta no fuso de quem roda o processo — uma API em UTC chamava de ontem o
 * que um aluno em BRT fez às 21h.
 */
export function diasAtras(dia: string, hoje: string): number {
  const antes = emUtc(dia);
  const agora = emUtc(hoje);
  if (antes === undefined || agora === undefined) return Number.POSITIVE_INFINITY;

  return Math.round((agora - antes) / 86400000);
}

function emUtc(data: string): number | undefined {
  const [ano, mes, dia] = data.split('-').map(Number);
  if (!ano || !mes || !dia) return undefined;
  return Date.UTC(ano, mes - 1, dia);
}

/**
 * A linha do histórico conta como prática feita?
 *
 * Trata o histórico anterior à Fase 6 como conclusão: até ali a API só mandava
 * práticas concluídas e a coluna `evento` não existia, então exigir o campo
 * apagaria o passado de quem já usa o app.
 *
 * `REPETIDA` também conta: é quem praticou de novo de propósito (PRA-06), e só
 * a interrupção carrega tempo parcial — nos outros tipos a prática foi inteira.
 * Deixá-la de fora apagava a segunda prática do dia da meta semanal e do
 * APR-006, cuja linha na Matriz é literalmente "Repetição voluntária".
 */
export function foiConcluida(item: PraticaRealizada): boolean {
  return item.evento === undefined || item.evento === 'CONCLUIDA' || item.evento === 'REPETIDA';
}
