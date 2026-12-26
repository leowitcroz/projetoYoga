import type {
  Conteudo,
  ContextoUsuario,
  ModificadorAplicado,
  PraticaRealizada,
  StatusSeguranca,
} from '@life/shared';

import type { EngineConfig } from './configuracao.js';
import { diasAtras } from './modificadores.js';

/**
 * Aprendizado do sistema (MOT-20) — a aba 06 da Matriz.
 *
 * "Aprender devagar: padrões persistentes e recentes ajustam preferências; não
 * substituem segurança nem objetivos deliberados." É a frase de abertura da
 * aba, e ela decide o desenho inteiro deste arquivo.
 *
 * O aprendizado entra como **mais uma leva de modificadores** no ranking, e
 * não como mudança no perfil gravado da pessoa. Três consequências que valem
 * mais do que a economia de código:
 *
 * 1. "Um evento isolado nunca muda o perfil" fica verdadeiro por construção —
 *    não há perfil para mudar.
 * 2. Cada ponto aplicado carrega o ID da regra e aparece na auditoria do
 *    MOT-10, então dá para abrir um dia e dizer qual padrão pesou.
 * 3. Mudar de hábito é mudar de recomendação no dia seguinte: o que manda é a
 *    janela de recência, e não uma preferência que ficou gravada um dia.
 */

/** A faixa de duração que o APR-001 aprende. */
const CURTA = { minimo: 20, maximo: 30 };

/** A partir de quanto tempo o APR-002 chama a prática de longa. */
const LONGA_A_PARTIR_DE = 45;

/**
 * Trata o histórico anterior à Fase 6 como conclusão.
 *
 * Até aqui a API só mandava práticas concluídas, e a coluna `evento` não
 * existia. Exigir o campo apagaria o passado de quem já usa o app.
 */
export function foiConcluida(item: PraticaRealizada): boolean {
  return item.evento === undefined || item.evento === 'CONCLUIDA';
}

/** As linhas do histórico dentro de uma janela de recência, em dias. */
function naJanela(historico: PraticaRealizada[], hoje: string, janela: number): PraticaRealizada[] {
  return historico.filter((item) => diasAtras(item.dia, hoje) <= janela);
}

function ehCurta(duracaoMin: number | undefined): boolean {
  return duracaoMin !== undefined && duracaoMin >= CURTA.minimo && duracaoMin <= CURTA.maximo;
}

function ehLonga(duracaoMin: number | undefined): boolean {
  return duracaoMin !== undefined && duracaoMin >= LONGA_A_PARTIR_DE;
}

/**
 * Os modificadores que o uso recente da pessoa sugere para este candidato.
 *
 * Devolve lista vazia quando não há padrão: histórico curto, sinal ausente ou
 * recência estourada não geram ponto nenhum. É o comportamento que a coluna
 * "Ocorrências mínimas" da aba 06 pede.
 */
export function modificadoresDeAprendizado(
  conteudo: Conteudo,
  contexto: ContextoUsuario,
  config: EngineConfig,
  status: StatusSeguranca,
  hoje: string,
): ModificadorAplicado[] {
  const { janelaAlta, ocorrenciasMinimas, efeitos } = config.aprendizado;
  const recentes = naJanela(contexto.historico, hoje, janelaAlta);
  const aplicados: ModificadorAplicado[] = [];

  // APR-001 — práticas de 20 a 30 min concluídas.
  //
  // A proteção da aba 06 é "não ultrapassa tempo disponível hoje": o que a
  // pessoa vem concluindo não pode empurrar uma prática que não cabe no tempo
  // que ela acabou de declarar no check-in. O hábito é sobre o passado; o
  // tempo de hoje é sobre hoje, e hoje ganha.
  const curtasConcluidas = recentes.filter(
    (item) => foiConcluida(item) && ehCurta(item.duracaoMin),
  ).length;

  if (
    curtasConcluidas >= ocorrenciasMinimas['APR-001'] &&
    ehCurta(conteudo.duracaoMin) &&
    conteudo.duracaoMin <= contexto.checkin.tempo
  ) {
    aplicados.push({
      regra: 'APR-001',
      pontos: efeitos['APR-001'],
      motivo: 'Você tem concluído mais as práticas desta duração',
    });
  }

  // APR-002 — práticas de 45 min ou mais interrompidas.
  //
  // "Não concluir motivo automaticamente": pode ter sido o horário, o
  // professor ou a intensidade, e o app não tem como saber qual. Por isso o
  // motivo relata o que aconteceu e para por aí.
  const longasInterrompidas = recentes.filter(
    (item) => item.evento === 'INTERROMPIDA' && ehLonga(item.duracaoMin),
  ).length;

  if (longasInterrompidas >= ocorrenciasMinimas['APR-002'] && ehLonga(conteudo.duracaoMin)) {
    aplicados.push({
      regra: 'APR-002',
      pontos: efeitos['APR-002'],
      motivo: 'Você costuma não chegar ao fim das práticas mais longas',
    });
  }

  return aplicados;
}
