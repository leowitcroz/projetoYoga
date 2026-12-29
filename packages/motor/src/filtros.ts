import type {
  Conteudo,
  ContextoUsuario,
  Exclusao,
  NivelExperiencia,
  StatusSeguranca,
} from '@life/shared';
import type { EngineConfig } from './configuracao.js';
import { foiConcluida } from './historico.js';

/**
 * Etapas 2 e 3 do fluxo (MOT-03, MOT-04): tempo e nível técnico.
 *
 * Vêm depois da segurança e antes do ranking. O tempo disponível é um teto
 * rígido — nada mais longo do que ele passa. O quanto a prática **aproveita**
 * esse tempo não se decide aqui: é um modificador do ranking, para que uma
 * prática mais curta e adequada ainda possa vencer uma do tamanho certo que
 * não serve para o estado de hoje.
 */

/** Até que nível técnico cada experiência abre (PER-003). */
const TETO_POR_EXPERIENCIA: Record<NivelExperiencia, number> = {
  nunca: 1,
  basico: 2,
  regular: 3,
  experiente: 5,
};

/** Quem nunca respondeu sobre a área começa pelo começo. */
const TETO_PADRAO = 1;

export function tetoTecnico(contexto: ContextoUsuario, conteudo: Conteudo): number {
  const nivel = contexto.perfil.experiencia[conteudo.area];
  return nivel ? TETO_POR_EXPERIENCIA[nivel] : TETO_PADRAO;
}

export interface Candidatura {
  conteudo: Conteudo;
  status: StatusSeguranca;
}

export interface ResultadoDosFiltros {
  candidatos: Candidatura[];
  exclusoes: Exclusao[];
}

/** A partir de que duração a prática conta como "do tamanho pedido". */
export function duracaoIdealMinima(minutos: number, config: EngineConfig): number {
  return Math.max(0, minutos - config.tempo.tolerancia);
}

/** O teto de duração de hoje. O degrau "60+" não tem teto de verdade. */
export function duracaoMaxima(minutos: number, config: EngineConfig): number {
  return minutos >= config.tempo.aberturaAPartirDe ? Number.POSITIVE_INFINITY : minutos;
}

/**
 * A aula de trilha que viria antes desta já foi concluída? (PER-008)
 *
 * Devolve o motivo da exclusão quando a aula pula o ponto em que a pessoa
 * parou, e `undefined` quando ela é a próxima devida — ou quando não é aula de
 * trilha nenhuma.
 *
 * Até 29/12/2026 ninguém guardava essa ordem na prática do dia: o que a
 * segurava, sem querer, era o bônus de continuidade, que ia para a aula 1 de
 * toda trilha e a empurrava para o topo. Tirado o bônus de quem nunca começou
 * a trilha, a aula 2 passou à frente da aula 1 só por ter score base maior, e
 * quem acabou de entrar no app recebia a segunda aula de um programa como
 * prática do dia. São dois trabalhos diferentes, e agora cada um tem o seu
 * lugar: o modificador premia continuidade, este filtro guarda a ordem.
 *
 * É a mesma regra que a etapa 7 já aplica às aulas (`aprenda-hoje`), e por isso
 * a conta de "onde parou" é a de lá: a maior ordem concluída, com as entradas
 * sem ordem fora da conta.
 */
function ordemPulada(conteudo: Conteudo, contexto: ContextoUsuario): string | undefined {
  if (conteudo.trilhaId === undefined || conteudo.ordemTrilha === undefined) return undefined;

  const ordens = contexto.historico
    .filter(foiConcluida)
    .filter((item) => item.trilhaId === conteudo.trilhaId && item.ordemTrilha !== undefined)
    .map((item) => item.ordemTrilha!);

  const ondeParou = ordens.length > 0 ? Math.max(...ordens) : 0;
  if (conteudo.ordemTrilha <= ondeParou + 1) return undefined;

  return ondeParou === 0
    ? `É a aula ${conteudo.ordemTrilha} de uma trilha que você ainda não começou`
    : `É a aula ${conteudo.ordemTrilha} e você parou na ${ondeParou}`;
}

export function filtrarPorTempoENivel(
  seguros: Candidatura[],
  contexto: ContextoUsuario,
  config: EngineConfig,
): ResultadoDosFiltros {
  const maximo = duracaoMaxima(contexto.checkin.tempo, config);
  const candidatos: Candidatura[] = [];
  const exclusoes: Exclusao[] = [];

  for (const item of seguros) {
    const { conteudo } = item;

    // MOT-03: nada de oferecer 32 minutos para quem tem 30.
    if (conteudo.duracaoMin > maximo) {
      exclusoes.push({
        conteudoId: conteudo.id,
        regra: 'MOT-03',
        motivo: `Dura ${conteudo.duracaoMin} min e hoje só há ${contexto.checkin.tempo} min`,
      });
      continue;
    }

    // MOT-04: nível técnico por área de experiência.
    const teto = tetoTecnico(contexto, conteudo);
    if (conteudo.nivelTecnico > teto) {
      exclusoes.push({
        conteudoId: conteudo.id,
        regra: 'MOT-04',
        motivo: `Nível ${conteudo.nivelTecnico} acima do que a experiência em ${conteudo.area} abre (${teto})`,
      });
      continue;
    }

    // PER-008: a ordem da trilha é pré-requisito, não sugestão.
    const pulada = ordemPulada(conteudo, contexto);
    if (pulada !== undefined) {
      exclusoes.push({
        conteudoId: conteudo.id,
        regra: 'PER-008',
        motivo: pulada,
      });
      continue;
    }

    candidatos.push(item);
  }

  return { candidatos, exclusoes };
}
