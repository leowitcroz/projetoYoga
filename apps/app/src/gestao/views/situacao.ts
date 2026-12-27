/**
 * A coluna "Situação" das listas da gestão (F6.5.6).
 *
 * No painel antigo, cada lista desenhava a situação como uma etiqueta e
 * pendurava embaixo dela as linhas de aviso: a devolução do master, a edição
 * esperando revisão, a orientação fora do rodízio. No cartão do celular não
 * cabe uma pilha de linhas por item, então os avisos entram na própria
 * situação, separados por ponto.
 *
 * O motivo da devolução vem por último e inteiro, de propósito: é o que a
 * professora precisa ler para saber o que arrumar, e cortá-lo em "..." faria
 * ela abrir a ficha só para descobrir o que já poderia estar ali.
 */
export function situacaoDoConteudo(
  nome: string,
  comentarioRevisao?: string | null,
  ...avisos: (string | false | null | undefined)[]
): string {
  return [nome, ...avisos, comentarioRevisao].filter(Boolean).join(' · ');
}
