import type {
  Conteudo,
  ContextoUsuario,
  Modalidade,
  ModificadorAplicado,
  PerfilDeEfeito,
  PraticaRealizada,
  StatusSeguranca,
} from '@life/shared';

import type { EngineConfig } from './configuracao.js';
import { diasAtras, foiConcluida } from './historico.js';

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

/** A partir de quanto tempo o APR-002 chama a prática de longa. */
const LONGA_A_PARTIR_DE = 45;

/** A partir de qual demanda física a prática conta como "mais ativa". */
const ATIVA_A_PARTIR_DE = 4;

/** A partir de qual valor uma dimensão conta como característica dominante. */
const DOMINANTE_A_PARTIR_DE = 4;

const DIMENSOES: (keyof PerfilDeEfeito)[] = [
  'intensidade',
  'mobilidade',
  'respiracaoCalma',
  'yogaNidra',
  'relaxamento',
  'ativacao',
];

/** As dimensões em que a prática entrega bastante. */
function dominantes(caracteristicas: PerfilDeEfeito | undefined): (keyof PerfilDeEfeito)[] {
  if (!caracteristicas) return [];
  return DIMENSOES.filter((dimensao) => caracteristicas[dimensao] >= DOMINANTE_A_PARTIR_DE);
}

/** Quantas vezes o valor mais frequente aparece, e qual é ele. */
function maisFrequente<T>(valores: T[]): { valor: T; vezes: number } | undefined {
  const contagem = new Map<T, number>();
  for (const valor of valores) contagem.set(valor, (contagem.get(valor) ?? 0) + 1);

  let melhor: { valor: T; vezes: number } | undefined;
  for (const [valor, vezes] of contagem) {
    if (!melhor || vezes > melhor.vezes) melhor = { valor, vezes };
  }
  return melhor;
}

/**
 * Encolhe os pontos para caberem no teto, mantendo a proporção entre eles.
 *
 * Cortar só o último modificador seria arbitrário — a ordem em que as regras
 * são avaliadas não diz qual delas importa menos. Encolher todas preserva o
 * peso relativo que a aba 06 deu a cada uma.
 */
function respeitarOTeto(aplicados: ModificadorAplicado[], teto: number): ModificadorAplicado[] {
  const soma = aplicados.reduce((total, item) => total + item.pontos, 0);
  if (Math.abs(soma) <= teto) return aplicados;

  const fator = teto / Math.abs(soma);
  return aplicados.map((item) => ({ ...item, pontos: Math.round(item.pontos * fator) }));
}

/** As linhas do histórico dentro de uma janela de recência, em dias. */
function naJanela(historico: PraticaRealizada[], hoje: string, janela: number): PraticaRealizada[] {
  return historico.filter((item) => diasAtras(item.dia, hoje) <= janela);
}

/**
 * A faixa de duração que a pessoa vem concluindo (APR-001).
 *
 * Até 29/12/2026 esta faixa era `20 a 30 min`, escrita em código. Isso tinha
 * dois problemas. O primeiro: quem forma hábito em 50 minutos nunca recebia o
 * empurrão, e a regra ficava sem efeito justamente para quem tinha mais
 * história. O segundo apareceu ao calibrar o MOT-03 — a faixa fixa era a mesma
 * que a penalidade de tempo já favorece, de modo que as duas regras diziam a
 * mesma coisa e o APR-001 não mudava decisão nenhuma. Agora o MOT-03 cuida do
 * tempo **de hoje** e o APR-001 cuida do hábito, que é outra coisa.
 *
 * Usa o primeiro e o terceiro quartis, e não o menor e o maior: uma única
 * prática de 10 minutos numa semana de 30 é exceção, e não pode arrastar a
 * faixa inteira. A tolerância em volta evita que quem conclui sempre 25 fique
 * sem empurrão numa de 30.
 *
 * `undefined` quando não há durações suficientes para falar em faixa.
 */
function faixaConcluida(
  concluidas: PraticaRealizada[],
  tolerancia: number,
): { minimo: number; maximo: number } | undefined {
  const duracoes = concluidas
    .map((item) => item.duracaoMin)
    .filter((valor): valor is number => valor !== undefined)
    .sort((a, b) => a - b);

  if (duracoes.length === 0) return undefined;

  const quartil = (parte: number) =>
    duracoes[Math.min(duracoes.length - 1, Math.floor(parte * duracoes.length))]!;

  return { minimo: quartil(0.25) - tolerancia, maximo: quartil(0.75) + tolerancia };
}

function naFaixa(
  duracaoMin: number | undefined,
  faixa: { minimo: number; maximo: number } | undefined,
): boolean {
  if (duracaoMin === undefined || faixa === undefined) return false;
  return duracaoMin >= faixa.minimo && duracaoMin <= faixa.maximo;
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
  const { janelaAlta, janelaMedia, ocorrenciasMinimas, efeitos, tetoDaSoma } = config.aprendizado;
  const recentes = naJanela(contexto.historico, hoje, janelaAlta);
  const aplicados: ModificadorAplicado[] = [];

  // APR-001 — a faixa de duração que a pessoa vem concluindo.
  //
  // A proteção da aba 06 é "não ultrapassa tempo disponível hoje": o que a
  // pessoa vem concluindo não pode empurrar uma prática que não cabe no tempo
  // que ela acabou de declarar no check-in. O hábito é sobre o passado; o
  // tempo de hoje é sobre hoje, e hoje ganha.
  const concluidas = recentes.filter(foiConcluida);
  const faixa = faixaConcluida(concluidas, config.aprendizado.toleranciaDaFaixa);

  if (
    concluidas.length >= ocorrenciasMinimas['APR-001'] &&
    naFaixa(conteudo.duracaoMin, faixa) &&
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

  // APR-003 e APR-004 — a direção que o corpo vem pedindo.
  //
  // A aba 06 chama o evento de "Troca". Nada no app emite troca hoje, e uma
  // troca também não diria *para onde* a pessoa queria ir. Quem diz é o
  // `intensidadePercebida` do feedback pós-prática (PRA-05), que já é
  // coletado: "leve demais" pede mais ativo, "pesada demais" pede mais
  // tranquilo. Interpretação aprovada por Leonardo em 26/12/2026 e registrada
  // na seção 12 do plano de desenvolvimento.
  //
  // As duas direções são exclusivas: contam-se as duas e vence a maioria.
  // Somar as duas num mesmo candidato seria dizer que a pessoa quer subir e
  // descer ao mesmo tempo; empate não move nada.
  const pedemMaisAtivo = recentes.filter(
    (item) => foiConcluida(item) && item.intensidadePercebida === 'leve-demais',
  ).length;
  const pedemMaisTranquilo = recentes.filter(
    (item) => foiConcluida(item) && item.intensidadePercebida === 'pesada-demais',
  ).length;

  const ehAtiva = conteudo.demandaFisica >= ATIVA_A_PARTIR_DE;

  // "Somente se segurança permitir" vale para o empurrão, não para o freio:
  // subir a demanda de quem está em atenção é o risco que a proteção existe
  // para evitar. Baixar nunca foi o risco.
  if (
    ehAtiva &&
    status === 'livre' &&
    pedemMaisAtivo > pedemMaisTranquilo &&
    pedemMaisAtivo >= ocorrenciasMinimas['APR-003']
  ) {
    aplicados.push({
      regra: 'APR-003',
      pontos: efeitos['APR-003'],
      motivo: 'Você tem achado as práticas recentes leves demais',
    });
  }

  if (
    ehAtiva &&
    pedemMaisTranquilo > pedemMaisAtivo &&
    pedemMaisTranquilo >= ocorrenciasMinimas['APR-004']
  ) {
    aplicados.push({
      regra: 'APR-004',
      pontos: efeitos['APR-004'],
      motivo: 'Você tem achado as práticas recentes pesadas demais',
    });
  }

  // APR-005 — "gostei" de professor e de modalidade.
  //
  // Recência média (90 dias): gostar de quem conduz muda bem mais devagar do
  // que a disposição do corpo, e uma janela curta jogaria fora a preferência
  // de quem pratica duas vezes por semana.
  //
  // "Limite para evitar bolha": o bônus vai para **um** professor e **uma**
  // modalidade, os mais citados. Sem esse corte, quem só pratica com a mesma
  // pessoa veria o ranking inteiro ganhar o mesmo empurrão, e a descoberta
  // (MOT-07) perderia a disputa todo dia.
  const gostou = naJanela(contexto.historico, hoje, janelaMedia).filter(
    (item) => foiConcluida(item) && item.gostou === true,
  );

  const professorPreferido = maisFrequente(
    gostou.map((item) => item.professor).filter((nome): nome is string => nome !== undefined),
  );
  const modalidadePreferida = maisFrequente(
    gostou.map((item) => item.modalidade).filter((nome): nome is Modalidade => nome !== undefined),
  );

  const casaProfessor =
    professorPreferido !== undefined &&
    professorPreferido.vezes >= ocorrenciasMinimas['APR-005'] &&
    conteudo.professor === professorPreferido.valor;
  const casaModalidade =
    modalidadePreferida !== undefined &&
    modalidadePreferida.vezes >= ocorrenciasMinimas['APR-005'] &&
    conteudo.modalidade === modalidadePreferida.valor;

  // Uma vez só, mesmo quando professor e modalidade casam os dois: o limite
  // da aba 06 é por preferência, não por critério que bateu.
  if ((casaProfessor || casaModalidade) && efeitos['APR-005'] !== 0) {
    aplicados.push({
      regra: 'APR-005',
      pontos: efeitos['APR-005'],
      motivo: casaProfessor
        ? 'Você tem gostado das práticas com este professor'
        : 'Você tem gostado das práticas desta modalidade',
    });
  }

  // APR-006 — repetição voluntária do mesmo conteúdo.
  //
  // "Não bloquear progressão": o efeito é +2, menor que o +10 da continuidade
  // de trilha, então gostar de repetir nunca passa à frente da próxima aula.
  const repeticoes = recentes.filter(
    (item) => foiConcluida(item) && item.conteudoId === conteudo.id,
  ).length;

  if (repeticoes >= ocorrenciasMinimas['APR-006'] && efeitos['APR-006'] !== 0) {
    aplicados.push({
      regra: 'APR-006',
      pontos: efeitos['APR-006'],
      motivo: 'Você tem voltado a esta prática',
    });
  }

  // APR-008 — o feedback de melhor/igual/pior.
  //
  // "Não inferir causalidade terapêutica": o que se conta é a coincidência
  // entre uma característica e o que a pessoa relatou depois, e o motivo diz
  // exatamente isso. A prática não melhorou nada — a pessoa relatou que se
  // sentiu melhor, que é outra frase (seção 9).
  //
  // "Igual" e feedback em branco não entram: um não é sinal, o outro não é
  // resposta.
  const avaliadas = recentes.filter(
    (item) => foiConcluida(item) && (item.comparacao === 'melhor' || item.comparacao === 'pior'),
  );
  const doCandidato = dominantes(conteudo.caracteristicas);

  const melhores = avaliadas.filter(
    (item) =>
      item.comparacao === 'melhor' &&
      dominantes(item.caracteristicas).some((d) => doCandidato.includes(d)),
  ).length;
  const piores = avaliadas.filter(
    (item) =>
      item.comparacao === 'pior' &&
      dominantes(item.caracteristicas).some((d) => doCandidato.includes(d)),
  ).length;

  const minimoOito = ocorrenciasMinimas['APR-008'];
  if (melhores >= minimoOito && melhores > piores) {
    aplicados.push({
      regra: 'APR-008',
      pontos: efeitos['APR-008'],
      motivo: 'Você costuma relatar que se sente melhor depois de práticas assim',
    });
  } else if (piores >= minimoOito && piores > melhores) {
    aplicados.push({
      regra: 'APR-008',
      pontos: -efeitos['APR-008'],
      motivo: 'Você costuma relatar que se sente pior depois de práticas assim',
    });
  }

  return respeitarOTeto(aplicados, tetoDaSoma);
}
