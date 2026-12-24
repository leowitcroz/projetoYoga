import { describe, expect, it } from 'vitest';
import type { OrientacaoDoAcervo } from '@life/shared';
import { ayurvedaHoje, sinaisAyurvedicos } from './ayurveda-hoje.js';
import { CONFIG_V1 } from './configuracao.js';
import { contextoDeTeste } from './contexto-de-teste.js';

const ORIENTACOES: OrientacaoDoAcervo[] = [
  { id: 'ORI-VATA', dosha: 'vata', sinais: ['AYU-002'] },
  { id: 'ORI-PITTA', dosha: 'pitta', sinais: ['AYU-005'] },
  { id: 'ORI-KAPHA', dosha: 'kapha', sinais: ['AYU-006', 'AYU-009'] },
  { id: 'ORI-GERAL', dosha: 'geral', sinais: [] },
];

/** Check-in que aciona os dois sinais de kapha que o app sabe ler. */
const DOIS_DE_KAPHA = { corpo: 'cansado', digestao: 'pesada' } as const;

describe('sinaisAyurvedicos', () => {
  it('AYU-006: corpo cansado é um sinal de kapha', () => {
    const sinais = sinaisAyurvedicos(contextoDeTeste({ checkin: { corpo: 'cansado' } }));

    expect(sinais.find((item) => item.dosha === 'kapha')?.sinais).toEqual(['AYU-006']);
  });

  it('AYU-009: digestão pesada é outro sinal de kapha', () => {
    const sinais = sinaisAyurvedicos(contextoDeTeste({ checkin: { digestao: 'pesada' } }));

    expect(sinais.find((item) => item.dosha === 'kapha')?.sinais).toEqual(['AYU-009']);
  });

  it('AYU-002: estresse alto é um sinal de vata', () => {
    const sinais = sinaisAyurvedicos(contextoDeTeste({ checkin: { estresse: 'alto' } }));

    expect(sinais.find((item) => item.dosha === 'vata')?.sinais).toEqual(['AYU-002']);
  });

  it('AYU-002: humor oscilando lê o mesmo sinal, sem contar duas vezes', () => {
    const sinais = sinaisAyurvedicos(
      contextoDeTeste({ checkin: { estresse: 'alto', humor: 'oscilando' } }),
    );

    // São duas perguntas que descrevem a mesma inquietação. A Matriz tem uma
    // linha só para ela, e contar 2 inflaria a confiança sem sinal novo.
    expect(sinais.find((item) => item.dosha === 'vata')?.sinais).toEqual(['AYU-002']);
  });

  it('AYU-001: a constituição do perfil não entra como sinal', () => {
    // "Não determina sozinho a recomendação": ela desempata, não conta.
    const sinais = sinaisAyurvedicos(contextoDeTeste({ perfil: { constituicao: 'vata' } }));

    expect(sinais).toEqual([]);
  });

  it('dia neutro não produz sinal nenhum', () => {
    expect(sinaisAyurvedicos(contextoDeTeste())).toEqual([]);
  });

  /**
   * O check-in semanal (AYV-02) é a fonte que faltava a pitta.
   *
   * Até a Fase 5, os sinais AYU-003, AYU-004, AYU-005, AYU-007 e AYU-008 não
   * tinham de onde vir: o check-in diário pergunta sono, energia, corpo, dor,
   * estresse, digestão e humor, e nada disso é apetite, intestino, calor ou
   * azia. Pitta era inalcançável, e havia um teste aqui provando isso.
   */
  it('AYU-004, AYU-005 e AYU-008: o check-in semanal dá fonte a pitta', () => {
    const contexto = contextoDeTeste({
      ayurvedaSemanal: {
        semana: '2026-W52',
        apetite: 'intensa',
        intestino: 'solto',
        sinais: ['calor', 'azia'],
      },
    });

    const pitta = sinaisAyurvedicos(contexto).find((grupo) => grupo.dosha === 'pitta');

    expect(pitta?.sinais).toEqual(['AYU-004', 'AYU-005', 'AYU-008']);
  });

  it('AYU-003 e AYU-007: ressecamento e fome irregular contam para vata', () => {
    const contexto = contextoDeTeste({
      ayurvedaSemanal: {
        semana: '2026-W52',
        apetite: 'irregular',
        intestino: 'ressecado',
        sinais: [],
      },
    });

    const vata = sinaisAyurvedicos(contexto).find((grupo) => grupo.dosha === 'vata');

    expect(vata?.sinais).toEqual(expect.arrayContaining(['AYU-003', 'AYU-007']));
  });

  it('semana sem nada a relatar não inventa sinal', () => {
    const contexto = contextoDeTeste({
      ayurvedaSemanal: {
        semana: '2026-W52',
        apetite: 'normal',
        intestino: 'normal',
        sinais: [],
      },
    });

    expect(sinaisAyurvedicos(contexto)).toEqual([]);
  });

  it('sem check-in semanal, nada muda em relação ao diário', () => {
    // A ausência do semanal não pode acrescentar nem tirar sinal nenhum.
    const comum = sinaisAyurvedicos(contextoDeTeste({ checkin: { corpo: 'cansado' } }));

    expect(comum).toEqual([{ dosha: 'kapha', sinais: ['AYU-006'] }]);
  });
});

describe('ayurvedaHoje (MOT-16, etapa 8)', () => {
  it('AYU-006 + AYU-009: dois sinais de kapha escolhem a orientação de kapha', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });

    const escolha = ayurvedaHoje(contexto, ORIENTACOES, CONFIG_V1);

    expect(escolha?.orientacaoId).toBe('ORI-KAPHA');
    expect(escolha?.confianca).toBe(2);
  });

  it('AYU-002: um sinal só não basta, devolve undefined', () => {
    // "Um sinal isolado não define dosha" — é a baixa confiança da aba 08.
    const contexto = contextoDeTeste({ checkin: { estresse: 'alto' } });

    expect(ayurvedaHoje(contexto, ORIENTACOES, CONFIG_V1)).toBeUndefined();
  });

  it('pessoa sem perfil e sem sinais devolve undefined', () => {
    // Foco de revisão 3: é o caso mais comum de todos no começo.
    expect(ayurvedaHoje(contextoDeTeste(), ORIENTACOES, CONFIG_V1)).toBeUndefined();
  });

  it('o limite de sinais vem da config, não do código', () => {
    const contexto = contextoDeTeste({ checkin: { estresse: 'alto' } });
    const frouxa = { ...CONFIG_V1, ayurveda: { sinaisParaConfiar: 1 } };

    expect(ayurvedaHoje(contexto, ORIENTACOES, frouxa)?.orientacaoId).toBe('ORI-VATA');
  });

  it('AYU-001: a constituição desempata entre doshas com o mesmo número de sinais', () => {
    const contexto = contextoDeTeste({
      perfil: { constituicao: 'vata' },
      checkin: { estresse: 'alto', corpo: 'cansado' },
    });
    const frouxa = { ...CONFIG_V1, ayurveda: { sinaisParaConfiar: 1 } };

    // Um sinal de vata e um de kapha. A constituição decide, sem virar sinal.
    const escolha = ayurvedaHoje(contexto, ORIENTACOES, frouxa);

    expect(escolha?.orientacaoId).toBe('ORI-VATA');
    expect(escolha?.confianca).toBe(1);
  });

  it('sem orientação do dosha vencedor, cai na geral', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });
    const semKapha = ORIENTACOES.filter((item) => item.dosha !== 'kapha');

    expect(ayurvedaHoje(contexto, semKapha, CONFIG_V1)?.orientacaoId).toBe('ORI-GERAL');
  });

  it('acervo de orientações vazio devolve undefined', () => {
    // Foco de revisão 1.
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });

    expect(ayurvedaHoje(contexto, [], CONFIG_V1)).toBeUndefined();
  });

  it('nem orientação do dosha nem geral: devolve undefined, não um id inventado', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });
    const soVata = ORIENTACOES.filter((item) => item.dosha === 'vata');

    expect(ayurvedaHoje(contexto, soVata, CONFIG_V1)).toBeUndefined();
  });

  it('a confiança devolvida é o número de sinais, não uma porcentagem', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });

    const escolha = ayurvedaHoje(contexto, ORIENTACOES, CONFIG_V1);

    expect(Number.isInteger(escolha?.confianca)).toBe(true);
    // Dois sinais são 2, e não 0.67 nem 67: é contagem, não proporção (AYU-001).
    expect(escolha?.confianca).toBe(2);
  });

  it('AYU-001: a constituição desempata também quando vem em segundo na ordem', () => {
    // O desempate precisa funcionar nos dois lados da comparação: com kapha,
    // que vem depois de vata na ordem da Matriz, o caminho é o outro.
    const contexto = contextoDeTeste({
      perfil: { constituicao: 'kapha' },
      checkin: { estresse: 'alto', corpo: 'cansado' },
    });
    const frouxa = { ...CONFIG_V1, ayurveda: { sinaisParaConfiar: 1 } };

    expect(ayurvedaHoje(contexto, ORIENTACOES, frouxa)?.orientacaoId).toBe('ORI-KAPHA');
  });

  it('com duas orientações do mesmo dosha, a escolha não depende da ordem do acervo', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });
    const duas = [
      { id: 'ORI-Z', dosha: 'kapha', sinais: [] },
      { id: 'ORI-A', dosha: 'kapha', sinais: [] },
    ];

    expect(ayurvedaHoje(contexto, duas, CONFIG_V1)?.orientacaoId).toBe('ORI-A');
    expect(ayurvedaHoje(contexto, [...duas].reverse(), CONFIG_V1)?.orientacaoId).toBe('ORI-A');
  });

  it('a orientação escolhida é a que atende os sinais do dia, não a primeira do alfabeto', () => {
    // Achado da revisão: `sinais` estava documentado no tipo como "sinais AYU
    // que esta orientação atende" e nunca era lido. O curador do painel (F3.7)
    // etiquetaria sinais sem efeito nenhum.
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });
    const duas = [
      { id: 'ORI-A', dosha: 'kapha', sinais: ['AYU-007'] },
      { id: 'ORI-B', dosha: 'kapha', sinais: ['AYU-006', 'AYU-009'] },
    ];

    expect(ayurvedaHoje(contexto, duas, CONFIG_V1)?.orientacaoId).toBe('ORI-B');
  });

  it('orientação sem sinal etiquetado continua servindo quando é a única', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });
    const semEtiqueta = [{ id: 'ORI-X', dosha: 'kapha', sinais: [] }];

    expect(ayurvedaHoje(contexto, semEtiqueta, CONFIG_V1)?.orientacaoId).toBe('ORI-X');
  });

  it('empate na interseção de sinais é desempatado pelo id', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });
    const duas = [
      { id: 'ORI-Z', dosha: 'kapha', sinais: ['AYU-006'] },
      { id: 'ORI-A', dosha: 'kapha', sinais: ['AYU-009'] },
    ];

    expect(ayurvedaHoje(contexto, duas, CONFIG_V1)?.orientacaoId).toBe('ORI-A');
    expect(ayurvedaHoje(contexto, [...duas].reverse(), CONFIG_V1)?.orientacaoId).toBe('ORI-A');
  });

  it('mesma entrada, mesma saída', () => {
    const contexto = contextoDeTeste({ checkin: DOIS_DE_KAPHA });

    expect(ayurvedaHoje(contexto, ORIENTACOES, CONFIG_V1)).toEqual(
      ayurvedaHoje(contexto, ORIENTACOES, CONFIG_V1),
    );
  });

  it('AYU-001: a confiança continua sendo contagem inteira, com os sinais novos', () => {
    const contexto = contextoDeTeste({
      ayurvedaSemanal: {
        semana: '2026-W52',
        apetite: 'intensa',
        intestino: 'normal',
        sinais: ['calor', 'azia'],
      },
    });

    const escolha = ayurvedaHoje(contexto, ORIENTACOES, CONFIG_V1);

    expect(escolha?.orientacaoId).toBe('ORI-PITTA');
    expect(Number.isInteger(escolha?.confianca)).toBe(true);
    expect(escolha?.confianca).toBe(3);
  });
});
