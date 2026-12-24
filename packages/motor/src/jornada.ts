import type { ContextoUsuario, Jornada, PraticaRealizada } from '@life/shared';
import type { EngineConfig } from './configuracao.js';

/**
 * Camada de Jornada (MOT-19) — o plano por trás do dia, da aba 11 da Matriz.
 *
 * As outras etapas respondem "o que faço hoje?". Esta responde "onde isso me
 * leva?", e é ela que impede o app de virar um sorteio diário: sem jornada,
 * cada dia ignora o anterior.
 *
 * Devolve só números, booleanos e IDs de regra. Nenhuma frase sai daqui, de
 * propósito: JOR-002 manda "sem punição por falha", e é muito mais fácil
 * garantir isso não havendo texto nenhum para cobrar — quem escreve o que a
 * pessoa lê é a tela, seguindo a seção 9.
 *
 * **JOR-003 (progressão) não está aqui.** A regra pede "pré-requisitos +
 * adesão + feedback" e o feedback pós-prática é o PRA-05, que entra na Fase 4
 * (F4.13). Implementar só a parte dos pré-requisitos daria uma progressão que
 * avança sem saber se a pessoa deu conta da sessão anterior — pior que não
 * ter. Fica pendente dessa dependência, e há um teste que afirma a ausência.
 */

const DIAS_DA_SEMANA = 7;

export function planejarJornada(
  contexto: ContextoUsuario,
  config: EngineConfig,
  agora: Date,
): Jornada {
  const regras: string[] = [];

  // JOR-001 — vem do perfil e o check-in do dia não apaga.
  const objetivoEstrategico = contexto.perfil.objetivoPrincipal;
  if (objetivoEstrategico) regras.push('JOR-001');

  // JOR-002 — meta semanal realista, sempre presente: todo mundo tem uma dose.
  const sessoesFeitasNaSemana = contarNaSemana(contexto.historico, agora);
  const sessoesPorSemana = metaSemanal(contexto, config, agora);
  regras.push('JOR-002');

  // JOR-004 — dia de trocar a sessão sem abandonar o programa.
  const emRecuperacao = precisaRecuperar(contexto);
  if (emRecuperacao) regras.push('JOR-004');

  // JOR-005 — há trilha em andamento; quem escolhe a aula é `aprendaHoje`.
  if (contexto.historico.some((item) => item.trilhaId !== undefined)) regras.push('JOR-005');

  // JOR-006 — diversidade sai do histórico recente, então sem histórico não há
  // do que diversificar. Quem aplica a fatia é `escolherDescoberta`.
  if (config.modificadores.fatiaDeDescoberta > 0 && contexto.historico.length > 0) {
    regras.push('JOR-006');
  }

  return { objetivoEstrategico, sessoesPorSemana, sessoesFeitasNaSemana, emRecuperacao, regras };
}

/**
 * JOR-002 — "planejar número realista de sessões".
 *
 * Realista quer dizer ancorado no histórico: quem pratica uma vez por semana
 * há um mês não é servido por uma meta de cinco, que só produz a sensação de
 * estar sempre devendo. A meta sobe de uma em uma, pela média do histórico
 * mais um.
 *
 * Sem histórico, porém, não há de onde ancorar, e aí vale o que a pessoa pediu
 * (ou o padrão da config). Limitar quem está começando pela própria ausência
 * de histórico daria meta 1 a todo mundo no primeiro dia.
 *
 * O piso é 1, nunca 0: meta zero é dizer "desista", que é exatamente a punição
 * por falha que a regra proíbe.
 */
function metaSemanal(contexto: ContextoUsuario, config: EngineConfig, agora: Date): number {
  const desejada = contexto.perfil.frequenciaDesejada ?? config.jornada.sessoesPadrao;
  if (contexto.historico.length === 0) return Math.max(1, desejada);

  const media = mediaPorSemana(contexto.historico, agora);
  return Math.max(1, Math.min(desejada, Math.floor(media) + 1));
}

/**
 * Média de sessões por semana no histórico.
 *
 * O divisor é o número de semanas entre a sessão mais antiga e hoje, no
 * mínimo 1 — é o que impede a divisão por zero quando só existe o dia de hoje
 * (foco de revisão 4).
 */
function mediaPorSemana(historico: PraticaRealizada[], agora: Date): number {
  const diasAtras = historico.map((item) => diferencaEmDias(item.dia, agora));
  const maisAntiga = Math.max(...diasAtras, 0);
  const semanas = Math.max(1, Math.ceil((maisAntiga + 1) / DIAS_DA_SEMANA));

  return historico.length / semanas;
}

/**
 * A "semana" são os últimos sete dias, e não a semana do calendário.
 *
 * Semana de calendário faria a meta reiniciar na virada de domingo para
 * segunda, e quem praticou sexta e sábado começaria a segunda devendo tudo de
 * novo. A janela móvel também dispensa decidir se a semana começa no domingo
 * ou na segunda, que muda de país para país.
 */
function contarNaSemana(historico: PraticaRealizada[], agora: Date): number {
  return historico.filter((item) => diferencaEmDias(item.dia, agora) < DIAS_DA_SEMANA).length;
}

/**
 * JOR-004 — "sono/energia/dor/carga recente". Qualquer um dos três basta: são
 * motivos independentes para trocar a sessão, não uma soma de pontos.
 */
function precisaRecuperar({ checkin }: ContextoUsuario): boolean {
  return checkin.sono === 'ruim' || checkin.energia === 'baixa' || checkin.dor !== 'nenhuma';
}

/**
 * Dias inteiros entre um `AAAA-MM-DD` e o relógio recebido.
 *
 * As duas datas viram meia-noite UTC antes da conta: comparar um dia sem hora
 * com um instante com hora faria o resultado depender do fuso de quem roda, e
 * o motor é determinístico.
 */
function diferencaEmDias(dia: string, agora: Date): number {
  const doHistorico = Date.parse(`${dia}T00:00:00Z`);
  const hoje = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate());

  return Math.round((hoje - doHistorico) / (24 * 60 * 60 * 1000));
}
