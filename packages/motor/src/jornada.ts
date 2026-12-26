import type { ContextoUsuario, Jornada, PraticaRealizada } from '@life/shared';
import { foiConcluida } from './historico.js';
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

/**
 * Quantas semanas de histórico entram na média da meta.
 *
 * O histórico que chega são as últimas 30 práticas, sem recorte de data. Sem
 * esta janela, uma sessão de um ano atrás entrava no divisor e achatava a
 * média: quem praticava sete vezes na semana recebia meta 1, e a tela dizia
 * "7 de 1". Quatro semanas é o passado que ainda descreve o presente.
 */
const SEMANAS_NA_MEDIA = 4;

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
  if (contexto.historico.some((item) => item.trilhaId !== undefined && foiConcluida(item))) {
    regras.push('JOR-005');
  }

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
  const recente = contexto.historico.filter((item) => {
    if (!foiConcluida(item)) return false;
    const dias = diferencaEmDias(item.dia, agora);
    return dias !== undefined && dias >= 0 && dias < SEMANAS_NA_MEDIA * DIAS_DA_SEMANA;
  });

  if (recente.length === 0) return Math.max(1, desejada);

  // A meta não sobe acima do que a pessoa pediu, mesmo que ela esteja fazendo
  // mais: superar o próprio objetivo é boa notícia, e transformar isso em meta
  // nova é como mover a trave depois do gol.
  const media = mediaPorSemana(recente, agora);

  return Math.max(1, Math.min(desejada, Math.floor(media) + 1));
}

/**
 * Média de sessões por semana no histórico.
 *
 * O divisor é o número de semanas entre a sessão mais antiga e hoje, no
 * mínimo 1 — é o que impede a divisão por zero quando só existe o dia de hoje
 * (foco de revisão 4).
 */
function mediaPorSemana(todo: PraticaRealizada[], agora: Date): number {
  // So conclusao conta como sessao. Desde a Fase 6 o historico tambem traz
  // interrupcoes, porque o APR-002 precisa delas, e contar quem parou no meio
  // faria a meta subir justamente para quem mais desiste (JOR-002).
  const historico = todo.filter(foiConcluida);
  const diasAtras = historico
    .map((item) => diferencaEmDias(item.dia, agora))
    .filter((dias): dias is number => dias !== undefined);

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
  return historico.filter((item) => {
    if (!foiConcluida(item)) return false;
    const dias = diferencaEmDias(item.dia, agora);
    // `dias >= 0` descarta data no futuro: quem informa o dia é o cliente, e
    // relógio adiantado existe. Sem isso, uma sessão de amanhã já contava.
    return dias !== undefined && dias >= 0 && dias < DIAS_DA_SEMANA;
  }).length;
}

/**
 * JOR-004 — "sono/energia/dor/carga recente". Qualquer um dos três basta: são
 * motivos independentes para trocar a sessão, não uma soma de pontos.
 */
function precisaRecuperar({ checkin }: ContextoUsuario): boolean {
  return checkin.sono === 'ruim' || checkin.energia === 'baixa' || checkin.dor !== 'nenhuma';
}

/**
 * Dias inteiros entre um `AAAA-MM-DD` e o relógio recebido, em UTC dos dois
 * lados — ou `undefined` quando a data não é uma data.
 *
 * O `dia` é gravado pelo cliente e o DTO só confere o formato
 * `\d{4}-\d{2}-\d{2}`, que aceita `2026-13-45`. Aí `Date.parse` devolve `NaN`,
 * e `NaN` atravessa tudo: `Math.max(1, NaN)` também é `NaN`, então nem o piso
 * da meta segurava, e `sessoesPorSemana` saía `null` no JSON da resposta. Uma
 * data impossível é dado ausente, não dado zero — por isso `undefined`, que o
 * compilador obriga a tratar.
 *
 * O lado do relógio usa `getUTCFullYear` e não `getFullYear`: com os campos
 * locais de um lado e meia-noite UTC do outro, a conta mudava de resultado
 * conforme o fuso da máquina, e o motor é determinístico.
 */
function diferencaEmDias(dia: string, agora: Date): number | undefined {
  const doHistorico = Date.parse(`${dia}T00:00:00Z`);
  if (Number.isNaN(doHistorico)) return undefined;

  const hoje = Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate());

  return Math.round((hoje - doHistorico) / (24 * 60 * 60 * 1000));
}
