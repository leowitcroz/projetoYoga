import type { Conteudo, ContextoUsuario, ModificadorAplicado, StatusSeguranca } from '@life/shared';
import type { EngineConfig } from './configuracao.js';
import { duracaoIdealMinima } from './filtros.js';

/**
 * Etapa 5 — modificadores (MOT-07).
 *
 * Ajustes que vêm depois do score base: continuidade da trilha, cansaço de
 * repetição e o freio de quem está em "atenção" pela segurança.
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

/** A próxima aula da trilha que a pessoa está fazendo (PER-008). */
function ehProximaDaTrilha(conteudo: Conteudo, contexto: ContextoUsuario): boolean {
  if (conteudo.trilhaId === undefined || conteudo.ordemTrilha === undefined) return false;

  const ultima = contexto.historico
    .filter((item) => item.trilhaId === conteudo.trilhaId && item.ordemTrilha !== undefined)
    .sort((a, b) => (b.ordemTrilha ?? 0) - (a.ordemTrilha ?? 0))[0];

  if (!ultima) return conteudo.ordemTrilha === 1;
  return conteudo.ordemTrilha === (ultima.ordemTrilha ?? 0) + 1;
}

/**
 * MOT-03 — o quanto a prática aproveita o tempo reservado.
 *
 * Quem separou uma hora não quer dez minutos. Mas isto é um desconto, não um
 * veto: a penalidade é menor que o peso do estado do dia, então a prática
 * certa para hoje ainda ganha de uma do tamanho certo que não serve. A pessoa
 * disse quanto tempo **tem**, não quanto precisa gastar.
 */
function penalidadeDeTempo(
  conteudo: Conteudo,
  contexto: ContextoUsuario,
  config: EngineConfig,
): ModificadorAplicado | null {
  const disponivel = contexto.checkin.tempo;
  const ideal = duracaoIdealMinima(disponivel, config);
  if (ideal <= 0 || conteudo.duracaoMin >= ideal) return null;

  // O desconto é proporcional ao tempo que fica sobrando.
  const sobra = (disponivel - conteudo.duracaoMin) / disponivel;
  const pontos = -Math.round(config.tempo.penalidadeMaxima * sobra * 10) / 10;

  return {
    regra: 'MOT-03',
    pontos,
    motivo: `Usa ${conteudo.duracaoMin} dos ${contexto.checkin.tempo} minutos que você tem`,
  };
}

export function aplicarModificadores(
  conteudo: Conteudo,
  status: StatusSeguranca,
  contexto: ContextoUsuario,
  config: EngineConfig,
  /** O dia de quem pratica, AAAA-MM-DD — não o relógio de quem calcula. */
  hoje: string,
): ModificadorAplicado[] {
  const aplicados: ModificadorAplicado[] = [];
  const { modificadores } = config;

  const tempo = penalidadeDeTempo(conteudo, contexto, config);
  if (tempo) aplicados.push(tempo);

  if (ehProximaDaTrilha(conteudo, contexto)) {
    aplicados.push({
      regra: 'PER-008',
      pontos: modificadores.continuidade,
      motivo: 'É a próxima aula da sua trilha',
    });
  }

  const feitoEm = contexto.historico
    .filter((item) => item.conteudoId === conteudo.id)
    .map((item) => diasAtras(item.dia, hoje));
  const maisRecente = feitoEm.length > 0 ? Math.min(...feitoEm) : Number.POSITIVE_INFINITY;

  if (maisRecente <= 1) {
    aplicados.push({
      regra: 'MOD-repeticao-ontem',
      pontos: modificadores.repeticaoOntem,
      // A faixa pega hoje (0 dias) e ontem (1). Dizer "ontem" para quem
      // praticou de manhã e abriu a Home à tarde é um texto que o app sabe
      // ser falso, e a seção 9 não aceita isso.
      motivo: maisRecente === 0 ? 'Você já praticou isto hoje' : 'Você praticou isto ontem',
    });
  } else if (maisRecente <= 3) {
    aplicados.push({
      regra: 'MOD-repeticao-3-dias',
      pontos: modificadores.repeticaoTresDias,
      motivo: 'Você praticou isto nos últimos dias',
    });
  }

  // Segurança em "atenção" não bloqueia, mas segura a prioridade (SEG-007).
  if (status === 'atencao') {
    aplicados.push({
      regra: 'SEG-007',
      pontos: -10,
      motivo: 'Exige atenção com o que você relatou hoje',
    });
  }

  if (status === 'adaptar') {
    aplicados.push({
      regra: 'SEG-002',
      pontos: -5,
      motivo: 'Entra na versão adaptada',
    });
  }

  return aplicados;
}

/**
 * Descoberta (MOT-07): reserva uma fatia das sugestões secundárias para
 * conteúdo que a pessoa ainda não praticou, para o app não virar uma bolha.
 *
 * A semente vem de fora para o motor continuar determinístico: mesma entrada,
 * mesma saída.
 */
export function escolherDescoberta(
  ordenados: { conteudo: Conteudo }[],
  contexto: ContextoUsuario,
  config: EngineConfig,
  semente: number,
): Conteudo | undefined {
  const novos = ordenados.filter(
    (item) => !contexto.historico.some((feito) => feito.conteudoId === item.conteudo.id),
  );
  if (novos.length === 0) return undefined;

  // A semente decide se hoje é um dia de descoberta.
  const sorteio = (semente % 100) / 100;
  if (sorteio >= config.modificadores.fatiaDeDescoberta) return undefined;

  return novos[semente % novos.length]?.conteudo;
}
