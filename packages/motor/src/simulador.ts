import type { AprId, Conteudo, ContextoUsuario, PraticaRealizada } from '@life/shared';

import type { EngineConfig } from './configuracao.js';
import { recomendarDia } from './recomendar.js';

/**
 * F6.6 — simulação de uso sintético, para ver o motor ao longo do tempo.
 *
 * Todos os outros testes olham um dia. Este olha três semanas, que é a única
 * escala em que o aprendizado existe: uma regra que exige cinco ocorrências
 * não cabe num teste de um dia, e um afunilamento — o app sugerindo sempre a
 * mesma prática — só aparece quando os dias se alimentam uns dos outros.
 *
 * Determinístico, como o resto do motor: mesma entrada, mesma saída. O
 * relógio e a semente vêm do índice do dia, nunca de `Date.now()`.
 */

/** A hora em que a pessoa simulada pratica. Ana pratica à noite (T01). */
const HORA_DA_PRATICA = 21;

/** A partir daqui a prática simulada é abandonada no meio. */
const LONGA_DEMAIS = 45;

export interface DiaSimulado {
  dia: string;
  principal?: { id: string; titulo: string; duracaoMin: number; modalidade: string };
  descoberta?: { id: string; titulo: string };
  /** As regras de aprendizado que pesaram na escolha do dia. */
  regrasAprendizado: AprId[];
}

function somarDias(dia: string, quantos: number): string {
  const [ano, mes, data] = dia.split('-').map(Number);
  const base = Date.UTC(ano ?? 1970, (mes ?? 1) - 1, data ?? 1) + quantos * 86_400_000;
  return new Date(base).toISOString().slice(0, 10);
}

/**
 * O que a pessoa simulada faz com a prática do dia.
 *
 * Conclui o que cabe no tempo que declarou e abandona o que passa de 45
 * minutos. É uma simplificação assumida: a pessoa de verdade desiste por
 * motivos que o app não conhece, e o simulador não finge conhecê-los — ele
 * só precisa gerar um padrão que o aprendizado possa ler.
 */
function comoReagiu(duracaoMin: number): 'CONCLUIDA' | 'INTERROMPIDA' {
  return duracaoMin >= LONGA_DEMAIS ? 'INTERROMPIDA' : 'CONCLUIDA';
}

export function simularSemanas(
  contextoInicial: ContextoUsuario,
  catalogo: Conteudo[],
  config: EngineConfig,
  semanas: number,
  inicio: string,
): DiaSimulado[] {
  const historico: PraticaRealizada[] = [];
  const dias: DiaSimulado[] = [];

  for (let i = 0; i < semanas * 7; i += 1) {
    const dia = somarDias(inicio, i);
    // O histórico é passado do mais recente para o mais antigo, que é como a
    // API o entrega (MOT-07).
    const contexto: ContextoUsuario = { ...contextoInicial, historico: [...historico].reverse() };

    const resultado = recomendarDia(contexto, catalogo, {
      config,
      dia,
      // Sem o `Z`: `periodoDoDia` lê a hora local, então fixar o instante em UTC
      // fazia a simulação mudar de resposta conforme o fuso de quem roda o
      // processo — 21:00Z é noite aqui e manhã num host em UTC+9. O
      // `packages/motor` é determinístico, e isso inclui os seus testes.
      agora: new Date(`${dia}T${HORA_DA_PRATICA}:00:00`),
      semente: i,
    });

    const principal = resultado.principal?.conteudo;

    // Os modificadores aplicados ficam na auditoria (MOT-10), e não no
    // `principal`: o que vai para a tela é a recomendação, e o porquê dela
    // mora no registro. Aqui é o registro que interessa.
    const regrasAprendizado =
      (resultado.auditoria.ranking ?? [])
        .find((candidato) => candidato.conteudo.id === principal?.id)
        ?.modificadores.map((modificador) => modificador.regra)
        .filter((regra): regra is AprId => regra.startsWith('APR-')) ?? [];

    dias.push({
      dia,
      principal: principal
        ? {
            id: principal.id,
            titulo: principal.titulo,
            duracaoMin: principal.duracaoMin,
            modalidade: principal.modalidade,
          }
        : undefined,
      descoberta: resultado.descoberta
        ? { id: resultado.descoberta.conteudo.id, titulo: resultado.descoberta.conteudo.titulo }
        : undefined,
      regrasAprendizado,
    });

    if (!principal) continue;

    historico.push({
      conteudoId: principal.id,
      dia,
      trilhaId: principal.trilhaId,
      ordemTrilha: principal.ordemTrilha,
      evento: comoReagiu(principal.duracaoMin),
      duracaoMin: principal.duracaoMin,
      modalidade: principal.modalidade,
      professor: principal.professor,
      caracteristicas: principal.caracteristicas,
      // A pessoa simulada gosta do que conclui e relata melhora: é o sinal que
      // APR-005 e APR-008 leem, e sem ele a simulação não exercitaria as duas.
      gostou: comoReagiu(principal.duracaoMin) === 'CONCLUIDA',
      intensidadePercebida: 'na-medida',
      comparacao: comoReagiu(principal.duracaoMin) === 'CONCLUIDA' ? 'melhor' : 'igual',
      hora: HORA_DA_PRATICA,
    });
  }

  return dias;
}
