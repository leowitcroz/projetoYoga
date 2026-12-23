/**
 * Quando um vídeo conta como assistido até o fim (EDU-07).
 *
 * Fica fora do serviço, sem Prisma e sem Nest, porque é a única parte disto
 * que tem casos de borda de verdade — e todos eles são sobre números, não
 * sobre banco.
 */

/**
 * Noventa por cento, e não cem.
 *
 * Quase ninguém assiste os créditos finais: exigir o vídeo inteiro deixaria
 * aula vista por completo marcada como pela metade para sempre, e a pessoa
 * teria de marcar na mão o que ela já fez.
 */
export const FRACAO_PARA_CONCLUIR = 0.9;

/**
 * A duração só vale se for plausível.
 *
 * Enquanto os metadados do vídeo não chegam, o player informa duração 0, e
 * num seek para o fim de um arquivo ainda não medido o navegador chega a
 * informar `Infinity`. Qualquer um dos dois, tratado como duração real,
 * concluiria a aula no primeiro segundo.
 */
export function duracaoPlausivel(duracaoSeg: number): boolean {
  return Number.isFinite(duracaoSeg) && duracaoSeg > 0;
}

/**
 * Chegou aos 90%?
 *
 * Duração desconhecida responde `false`: sem saber o tamanho do vídeo não há
 * como dizer que ele acabou, e errar para "não concluiu" só custa um toque no
 * botão — errar para "concluiu" apaga da lista uma aula que a pessoa ainda
 * quer ver.
 */
export function concluiuPeloTempo(segundosVistos: number, duracaoSeg: number): boolean {
  if (!duracaoPlausivel(duracaoSeg)) return false;
  return segundosVistos >= duracaoSeg * FRACAO_PARA_CONCLUIR;
}

/**
 * Onde o player deve recomeçar.
 *
 * Retomar exatamente no fim deixaria a pessoa olhando para o último quadro
 * parado, sem entender por que o vídeo "não toca". Quem já chegou ao fim
 * recomeça do zero; quem parou no meio volta alguns segundos atrás, porque
 * ninguém retoma uma explicação no exato milissegundo em que saiu.
 */
export const SEGUNDOS_DE_RECUO = 5;

export function ondeRetomar(segundosVistos: number, duracaoSeg: number): number {
  if (concluiuPeloTempo(segundosVistos, duracaoSeg)) return 0;
  return Math.max(0, Math.floor(segundosVistos) - SEGUNDOS_DE_RECUO);
}

/**
 * Limpa o que o player mandou antes de guardar.
 *
 * O tempo chega de um `<video>` ou de um iframe de terceiro: pode vir
 * fracionado, negativo depois de um seek, `NaN` quando a mídia falha, ou
 * maior que a duração. O banco guarda inteiros, e nenhum deles deve passar.
 */
export function limparTempo(segundos: number, duracaoSeg: number): number {
  if (!Number.isFinite(segundos) || segundos < 0) return 0;
  const inteiro = Math.floor(segundos);
  if (!duracaoPlausivel(duracaoSeg)) return inteiro;
  return Math.min(inteiro, Math.floor(duracaoSeg));
}
