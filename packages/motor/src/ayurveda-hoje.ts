import type { AyurvedaHoje, ContextoUsuario, OrientacaoDoAcervo } from '@life/shared';
import type { EngineConfig } from './configuracao.js';

/**
 * Etapa 8 da aba 08 — a leitura ayurvédica do dia (MOT-16).
 *
 * A camada ayurvédica é tradicional e complementar, e o Bloco 4 da Matriz abre
 * mandando "separar explicitamente linguagem ayurvédica de afirmações
 * biomédicas". Por isso esta etapa devolve um id de orientação e uma contagem
 * de sinais, e nada mais: quem escreve o texto é o acervo, revisado por gente.
 *
 * `confianca` é contagem inteira de sinais, nunca porcentagem — AYU-001 manda
 * "evitar precisão matemática falsa", e "80% vata" é exatamente isso.
 */

/** Um sinal do Bloco 4 e a pergunta do check-in que o aciona. */
interface LeituraDeSinal {
  id: string;
  dosha: 'vata' | 'pitta' | 'kapha';
  presente: (contexto: ContextoUsuario) => boolean;
}

/**
 * Os sinais do Bloco 4, e de onde cada um vem.
 *
 * A Matriz lista AYU-002 a AYU-009 e marca cada linha como diária ou semanal.
 * O check-in diário pergunta sono, energia, corpo, dor, estresse, digestão e
 * humor; o check-in semanal de Ayurveda (AYV-02) pergunta apetite, intestino e
 * os sinais que a pessoa reconhece em si. Juntos, cobrem as oito linhas:
 *
 *   AYU-002 (inquietação)         → vata  — diário
 *   AYU-003 (ressecamento)        → vata  — semanal
 *   AYU-004 (calor excessivo)     → pitta — semanal
 *   AYU-005 (azia/queimação)      → pitta — semanal
 *   AYU-006 (peso/lentidão)       → kapha — diário
 *   AYU-007 (fome irregular)      → vata  — semanal
 *   AYU-008 (fome muito intensa)  → pitta — semanal
 *   AYU-009 (peso após refeição)  → kapha — diário
 *
 * Quem não respondeu o semanal fica com os três diários, e pitta volta a ser
 * inalcançável para essa pessoa — o que é correto: sem a resposta, não há sinal
 * nenhum a afirmar.
 */
const SINAIS: LeituraDeSinal[] = [
  {
    // "Inquietação". As duas perguntas descrevem o mesmo estado, e a Matriz tem
    // uma linha só: qualquer uma aciona o sinal, as duas juntas não contam 2.
    id: 'AYU-002',
    dosha: 'vata',
    presente: ({ checkin }) => checkin.estresse === 'alto' || checkin.humor === 'oscilando',
  },
  {
    // "Peso/lentidão".
    id: 'AYU-006',
    dosha: 'kapha',
    presente: ({ checkin }) => checkin.corpo === 'cansado' || checkin.energia === 'baixa',
  },
  {
    // "Ressecamento" (semanal).
    id: 'AYU-003',
    dosha: 'vata',
    presente: ({ ayurvedaSemanal }) => ayurvedaSemanal?.intestino === 'ressecado',
  },
  {
    // "Calor excessivo" (semanal).
    id: 'AYU-004',
    dosha: 'pitta',
    presente: ({ ayurvedaSemanal }) => ayurvedaSemanal?.sinais.includes('calor') === true,
  },
  {
    // "Azia ou queimação" (semanal).
    id: 'AYU-005',
    dosha: 'pitta',
    presente: ({ ayurvedaSemanal }) => ayurvedaSemanal?.sinais.includes('azia') === true,
  },
  {
    // "Fome irregular" (semanal).
    id: 'AYU-007',
    dosha: 'vata',
    presente: ({ ayurvedaSemanal }) => ayurvedaSemanal?.apetite === 'irregular',
  },
  {
    // "Fome muito intensa" (semanal).
    id: 'AYU-008',
    dosha: 'pitta',
    presente: ({ ayurvedaSemanal }) => ayurvedaSemanal?.apetite === 'intensa',
  },
  {
    // "Peso após refeição".
    id: 'AYU-009',
    dosha: 'kapha',
    presente: ({ checkin }) => checkin.digestao === 'pesada',
  },
];

const ORDEM_DOS_DOSHAS = ['vata', 'pitta', 'kapha'] as const;

/**
 * Os sinais acionados hoje, agrupados por dosha.
 *
 * A constituição do perfil (AYU-001) **não** entra: ela é contexto, desempata,
 * e a Matriz é explícita em "não determina sozinho a recomendação". Deixá-la
 * contar como sinal daria confiança 1 a todo mundo que preencheu o cadastro.
 */
export function sinaisAyurvedicos(
  contexto: ContextoUsuario,
): { dosha: string; sinais: string[] }[] {
  return ORDEM_DOS_DOSHAS.map((dosha) => ({
    dosha,
    sinais: SINAIS.filter((sinal) => sinal.dosha === dosha && sinal.presente(contexto)).map(
      (sinal) => sinal.id,
    ),
  })).filter((grupo) => grupo.sinais.length > 0);
}

export function ayurvedaHoje(
  contexto: ContextoUsuario,
  orientacoes: OrientacaoDoAcervo[],
  config: EngineConfig,
): AyurvedaHoje | undefined {
  if (orientacoes.length === 0) return undefined;

  const porDosha = sinaisAyurvedicos(contexto);
  if (porDosha.length === 0) return undefined;

  const vencedor = elegerDosha(porDosha, contexto.perfil.constituicao);
  if (vencedor.sinais.length < config.ayurveda.sinaisParaConfiar) return undefined;

  // Sem orientação do dosha, a geral serve: ela não afirma dosha nenhum, então
  // mostrá-la não arrisca dizer à pessoa algo que os sinais não sustentam.
  const escolhida =
    melhorPara(orientacoes, vencedor.dosha, vencedor.sinais) ??
    melhorPara(orientacoes, 'geral', vencedor.sinais);
  if (!escolhida) return undefined;

  return { orientacaoId: escolhida.id, confianca: vencedor.sinais.length };
}

/**
 * Mais sinais ganha. No empate, a constituição do perfil decide (AYU-001) — é
 * para isto que ela serve. Sem constituição, a ordem vata/pitta/kapha da
 * própria Matriz desempata, para a saída nunca depender da ordem do acervo.
 */
export function elegerDosha(
  porDosha: { dosha: string; sinais: string[] }[],
  constituicao: string | undefined,
): { dosha: string; sinais: string[] } {
  return [...porDosha].sort((a, b) => {
    const porQuantidade = b.sinais.length - a.sinais.length;
    if (porQuantidade !== 0) return porQuantidade;

    if (constituicao) {
      if (a.dosha === constituicao) return -1;
      if (b.dosha === constituicao) return 1;
    }

    return (
      ORDEM_DOS_DOSHAS.indexOf(a.dosha as 'vata') - ORDEM_DOS_DOSHAS.indexOf(b.dosha as 'vata')
    );
  })[0]!;
}

/**
 * Entre as orientações do dosha, a que mais atende os sinais de hoje.
 *
 * `OrientacaoDoAcervo.sinais` diz quais sinais AYU aquela orientação atende, e
 * é o curador no painel (F3.7) quem etiqueta. Escolher pela ordem alfabética do
 * id ignorava esse trabalho: para quem relatou só letargia (AYU-006), vinha a
 * orientação sobre peso depois de comer, só por começar com "A".
 *
 * Orientação sem etiqueta tem interseção zero, e portanto perde para qualquer
 * uma etiquetada — mas continua servindo quando é a única do dosha. Empate
 * resolvido pelo id, para a saída não depender da ordem do acervo.
 */
function melhorPara(
  orientacoes: OrientacaoDoAcervo[],
  dosha: string,
  sinaisDeHoje: string[],
): OrientacaoDoAcervo | undefined {
  const atendidos = (item: OrientacaoDoAcervo) =>
    item.sinais.filter((sinal) => sinaisDeHoje.includes(sinal)).length;

  return orientacoes
    .filter((item) => item.dosha === dosha)
    .sort((a, b) => atendidos(b) - atendidos(a) || a.id.localeCompare(b.id))[0];
}
