import type { Candidato } from '@life/shared';

/**
 * "Explore algo novo" (HOME-06).
 *
 * A `fatiaDeDescoberta` dos modificadores já empurra o score de quem a pessoa
 * nunca praticou, mas esse empurrão se dissolve no ranking: nada na resposta
 * dizia *qual* item era o de descobrir, e por isso a Home não tinha o que
 * mostrar nesta seção.
 *
 * Três regras, nesta ordem:
 *
 * 1. **Modalidade que ainda não está na tela.** Sugerir "algo novo" da mesma
 *    natureza da prática principal não é descoberta nenhuma.
 * 2. **Só o que a segurança liberou sem ressalva.** A etapa 1 já tirou o que
 *    é proibido, mas o que pede adaptação não entra como convite a explorar:
 *    descoberta é para experimentar, e experimentar com ressalva é o oposto
 *    do SEG-R02.
 * 3. **Presa ao par pessoa + dia.** Sorteada a cada abertura, a sugestão
 *    trocaria enquanto a pessoa olha a tela, o que parece defeito. É a mesma
 *    decisão que o sorteio da aba Ayurveda tomou.
 */
export function descobertaDoDia(
  candidatas: Candidato[],
  jaEscolhidas: Candidato[],
  semente: string,
): Candidato | undefined {
  const idsNaTela = new Set(jaEscolhidas.map((item) => item.conteudo.id));
  const modalidadesNaTela = new Set(jaEscolhidas.map((item) => item.conteudo.modalidade));

  const possiveis = candidatas.filter(
    (item) =>
      !idsNaTela.has(item.conteudo.id) &&
      !modalidadesNaTela.has(item.conteudo.modalidade) &&
      item.statusSeguranca === 'livre',
  );

  if (possiveis.length === 0) return undefined;

  // Ordem estável antes de sortear: sem isto a escolha dependeria da ordem em
  // que o catálogo chegou, e a função deixaria de ser determinística.
  const ordenadas = [...possiveis].sort((a, b) => a.conteudo.id.localeCompare(b.conteudo.id));

  return ordenadas[numeroDaSemente(semente) % ordenadas.length];
}

/**
 * Um número estável a partir de um texto (djb2).
 *
 * O motor não pode usar `Math.random`: a mesma entrada precisa dar a mesma
 * saída, hoje e no teste de amanhã.
 */
function numeroDaSemente(semente: string): number {
  let numero = 5381;

  for (let i = 0; i < semente.length; i += 1) {
    numero = (numero * 33) ^ semente.charCodeAt(i);
  }

  return Math.abs(numero);
}
