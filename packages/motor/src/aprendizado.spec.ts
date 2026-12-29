import type { Conteudo, PerfilDeEfeito, PraticaRealizada } from '@life/shared';
import { describe, expect, it } from 'vitest';

import { modificadoresDeAprendizado } from './aprendizado.js';
import { CONFIG_V1 } from './configuracao.js';
import { contextoDeTeste } from './contexto-de-teste.js';
import { recomendarDia } from './recomendar.js';

/**
 * Aprendizado do sistema (MOT-20, aba 06 da Matriz).
 *
 * Um teste por regra APR, com o ID no nome (F6.2). O que cada um prova é a
 * linha da aba 06: quantas ocorrências a regra exige, dentro de que recência,
 * quanto pesa no máximo e qual proteção a segura.
 */

const HOJE = '2026-12-26';

function diasAntes(dias: number): string {
  const base = Date.UTC(2026, 11, 26) - dias * 86_400_000;
  return new Date(base).toISOString().slice(0, 10);
}

function efeito(parcial: Partial<PerfilDeEfeito> = {}): PerfilDeEfeito {
  return {
    intensidade: 0,
    mobilidade: 0,
    respiracaoCalma: 0,
    yogaNidra: 0,
    relaxamento: 0,
    ativacao: 0,
    ...parcial,
  };
}

/** Uma prática candidata, com só o que as regras de duração olham. */
function praticaDe(duracaoMin: number, extras: Partial<Conteudo> = {}): Conteudo {
  return {
    id: `c-${duracaoMin}`,
    titulo: `Prática de ${duracaoMin} min`,
    tipo: 'pratica',
    modalidade: 'hatha',
    duracaoMin,
    nivelTecnico: 2,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: {},
    caracteristicas: efeito(),
    aprovado: true,
    ...extras,
  };
}

/** `n` linhas de histórico, uma por dia, da mais recente para a mais antiga. */
function historico(
  n: number,
  campos: Partial<PraticaRealizada> = {},
  primeiroDiaAtras = 1,
): PraticaRealizada[] {
  return Array.from({ length: n }, (_, i) => ({
    conteudoId: `feito-${i}`,
    dia: diasAntes(primeiroDiaAtras + i),
    evento: 'CONCLUIDA' as const,
    ...campos,
  }));
}

function concluidas(n: number, campos: Partial<PraticaRealizada> = {}, primeiroDiaAtras = 1) {
  return historico(n, { evento: 'CONCLUIDA', ...campos }, primeiroDiaAtras);
}

function interrompidas(n: number, campos: Partial<PraticaRealizada> = {}, primeiroDiaAtras = 1) {
  return historico(n, { evento: 'INTERROMPIDA', ...campos }, primeiroDiaAtras);
}

describe('Aprendizado — o que a duração ensina', () => {
  it('APR-001: cinco práticas de 20 a 30 min concluídas puxam a duração curta para cima', () => {
    const contexto = contextoDeTeste({ historico: concluidas(5, { duracaoMin: 25 }) });

    const pontos = modificadoresDeAprendizado(praticaDe(20), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-001', pontos: 5 }));
  });

  it('APR-001: quatro ocorrências ainda não ensinam nada', () => {
    const contexto = contextoDeTeste({ historico: concluidas(4, { duracaoMin: 25 }) });

    const pontos = modificadoresDeAprendizado(praticaDe(20), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toEqual([]);
  });

  it('APR-001: um evento isolado nunca muda a recomendação', () => {
    const contexto = contextoDeTeste({ historico: concluidas(1, { duracaoMin: 25 }) });

    const pontos = modificadoresDeAprendizado(praticaDe(20), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toEqual([]);
  });

  it('APR-001: a preferência observada não ultrapassa o tempo disponível hoje', () => {
    // A proteção da aba 06. Quem só tem 15 minutos hoje não recebe um empurrão
    // para uma prática de 25, por mais que venha concluindo práticas de 25.
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 25 }),
      checkin: { tempo: 15 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(25), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toEqual([]);
  });

  it('APR-001: práticas fora da janela de recência não contam', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 25 }, 40),
    });

    const pontos = modificadoresDeAprendizado(praticaDe(20), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toEqual([]);
  });

  it('APR-001: não empurra uma prática que está fora da faixa aprendida', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 25 }),
      checkin: { tempo: 90 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(60), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos.some((item) => item.regra === 'APR-001')).toBe(false);
  });

  it('APR-001: quem conclui práticas longas recebe o empurrão nas longas', () => {
    // A faixa é aprendida, não fixa. Antes de 29/12/2026 ela era 20 a 30 min
    // escrita em código: quem só concluía práticas de 50 minutos não recebia
    // empurrão nenhum, e o APR-001 ficava sem efeito justamente para quem
    // mais tinha hábito formado.
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 50 }),
      checkin: { tempo: 60 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(50), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-001', pontos: 5 }));
  });

  it('APR-001: quem conclui práticas longas não é empurrado para as curtas', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 50 }),
      checkin: { tempo: 60 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(20), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos.some((item) => item.regra === 'APR-001')).toBe(false);
  });

  it('APR-001: a faixa acompanha o miolo do histórico, não os extremos', () => {
    // Quatro de 30 e uma de 10: a de 10 é a exceção, e não pode arrastar a
    // faixa para baixo. Por isso a conta usa o primeiro e o terceiro quartis,
    // e não o menor e o maior.
    const contexto = contextoDeTeste({
      historico: [...concluidas(4, { duracaoMin: 30 }), ...concluidas(1, { duracaoMin: 10 })],
      checkin: { tempo: 60 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(10), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos.some((item) => item.regra === 'APR-001')).toBe(false);
  });

  it('APR-002: cinco práticas de 45+ min interrompidas puxam a duração longa para baixo', () => {
    const contexto = contextoDeTeste({
      historico: interrompidas(5, { duracaoMin: 60 }),
      checkin: { tempo: 90 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(60), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-002', pontos: -5 }));
  });

  it('APR-002: a conclusão de uma prática longa não conta como abandono', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 60 }),
      checkin: { tempo: 90 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(60), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos.some((item) => item.regra === 'APR-002')).toBe(false);
  });

  it('APR-002: o motivo não afirma por que a pessoa parou', () => {
    // "Não concluir motivo automaticamente" (aba 06): pode ter sido o horário,
    // o professor ou a intensidade, e o app não sabe qual.
    const contexto = contextoDeTeste({
      historico: interrompidas(5, { duracaoMin: 60 }),
      checkin: { tempo: 90 },
    });

    const pontos = modificadoresDeAprendizado(praticaDe(60), contexto, CONFIG_V1, 'livre', HOJE);
    const motivo = pontos.find((item) => item.regra === 'APR-002')?.motivo ?? '';

    expect(motivo).not.toMatch(/porque|por causa|já que|o motivo|cansa|difícil/i);
  });

  it('MOT-20: histórico vazio não gera modificador nenhum', () => {
    const pontos = modificadoresDeAprendizado(
      praticaDe(25),
      contextoDeTeste({}),
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos).toEqual([]);
  });

  it('MOT-20: histórico antigo, sem o campo `evento`, continua contando como conclusão', () => {
    // Compatibilidade: até a Fase 6 o histórico só trazia conclusões e não
    // tinha a coluna. Ignorar essas linhas apagaria o passado de quem já usa.
    const contexto = contextoDeTeste({
      historico: concluidas(5, { duracaoMin: 25, evento: undefined }),
    });

    const pontos = modificadoresDeAprendizado(praticaDe(20), contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-001' }));
  });
});

describe('Aprendizado \u2014 o que a intensidade percebida ensina', () => {
  const ATIVA = praticaDe(30, { demandaFisica: 4 });

  it('APR-003: cinco "leve demais" pedem algo mais ativo', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { intensidadePercebida: 'leve-demais' }),
    });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-003', pontos: 4 }));
  });

  it('APR-004: cinco "pesada demais" pedem algo mais tranquilo', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { intensidadePercebida: 'pesada-demais' }),
    });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-004', pontos: -4 }));
  });

  it('APR-003: seguran\u00e7a em aten\u00e7\u00e3o suspende o empurr\u00e3o para mais ativo', () => {
    // "Somente se seguran\u00e7a permitir" (aba 06). Quem relatou algo que pede
    // aten\u00e7\u00e3o hoje n\u00e3o recebe empurr\u00e3o para subir a demanda.
    const contexto = contextoDeTeste({
      historico: concluidas(5, { intensidadePercebida: 'leve-demais' }),
    });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'atencao', HOJE);

    expect(pontos.some((item) => item.regra === 'APR-003')).toBe(false);
  });

  it('APR-004: seguran\u00e7a em aten\u00e7\u00e3o n\u00e3o suspende o freio para mais tranquilo', () => {
    // Proteger \u00e9 sempre permitido: a prote\u00e7\u00e3o da aba 06 existe para n\u00e3o
    // subir a demanda de quem est\u00e1 em aten\u00e7\u00e3o, nunca para impedir baix\u00e1-la.
    const contexto = contextoDeTeste({
      historico: concluidas(5, { intensidadePercebida: 'pesada-demais' }),
    });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'atencao', HOJE);

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-004' }));
  });

  it('APR-003: as duas dire\u00e7\u00f5es nunca se aplicam ao mesmo tempo', () => {
    const contexto = contextoDeTeste({
      historico: [
        ...concluidas(6, { intensidadePercebida: 'leve-demais' }, 1),
        ...concluidas(5, { intensidadePercebida: 'pesada-demais' }, 7),
      ],
    });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'livre', HOJE);
    const direcoes = pontos.filter((item) => item.regra === 'APR-003' || item.regra === 'APR-004');

    expect(direcoes).toHaveLength(1);
    expect(direcoes[0]?.regra).toBe('APR-003');
  });

  it('APR-004: empate entre as duas dire\u00e7\u00f5es n\u00e3o move nada', () => {
    const contexto = contextoDeTeste({
      historico: [
        ...concluidas(5, { intensidadePercebida: 'leve-demais' }, 1),
        ...concluidas(5, { intensidadePercebida: 'pesada-demais' }, 6),
      ],
    });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos.some((i) => i.regra === 'APR-003' || i.regra === 'APR-004')).toBe(false);
  });

  it('APR-003: feedback em branco n\u00e3o conta como resposta', () => {
    // PRA-05 diz que o feedback \u00e9 opcional: pular \u00e9 resposta v\u00e1lida, e contar
    // o vazio como "na medida" inventaria uma opini\u00e3o que ningu\u00e9m deu.
    const contexto = contextoDeTeste({ historico: concluidas(5) });

    const pontos = modificadoresDeAprendizado(ATIVA, contexto, CONFIG_V1, 'livre', HOJE);

    expect(pontos.some((i) => i.regra === 'APR-003' || i.regra === 'APR-004')).toBe(false);
  });

  it('APR-003: pr\u00e1tica tranquila n\u00e3o recebe o empurr\u00e3o de "mais ativo"', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { intensidadePercebida: 'leve-demais' }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { demandaFisica: 2 }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos.some((item) => item.regra === 'APR-003')).toBe(false);
  });
});

describe('Aprendizado \u2014 prefer\u00eancia e caracter\u00edsticas', () => {
  const CALMA = efeito({ respiracaoCalma: 5 });

  it('APR-005: cinco "gostei" do mesmo professor pesam a favor dele', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { gostou: true, professor: 'Marina' }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { professor: 'Marina' }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-005', pontos: 3 }));
  });

  it('APR-005: cinco "gostei" da mesma modalidade pesam a favor dela', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { gostou: true, modalidade: 'yin' }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { modalidade: 'yin' }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-005', pontos: 3 }));
  });

  it('APR-005: o professor preferido nunca domina o ranking', () => {
    // A prote\u00e7\u00e3o contra bolha da aba 06, medida onde ela importa: no
    // resultado. Uma pr\u00e1tica do professor preferido, errada para o estado de
    // hoje, perde para a pr\u00e1tica certa de outro professor.
    // N\u00edvel t\u00e9cnico 1 nas duas: sem experi\u00eancia declarada o teto do PER-003 \u00e9 1,
    // e qualquer coisa acima disso sairia do ranking antes da disputa.
    const certaParaHoje = praticaDe(30, {
      id: 'CERTA',
      professor: 'Outro',
      nivelTecnico: 1,
      caracteristicas: CALMA,
    });
    const doPreferido = praticaDe(30, {
      id: 'DO-PREFERIDO',
      professor: 'Marina',
      nivelTecnico: 1,
      caracteristicas: efeito({ ativacao: 5, intensidade: 4 }),
      demandaFisica: 4,
    });

    const contexto = contextoDeTeste({
      historico: concluidas(5, { gostou: true, professor: 'Marina' }),
      // Dia que pede calma: sono ruim, energia baixa, estresse alto.
      checkin: { sono: 'ruim', energia: 'baixa', estresse: 'alto', tempo: 30 },
    });

    const resultado = recomendarDia(contexto, [certaParaHoje, doPreferido], {
      dia: HOJE,
      agora: new Date('2026-12-26T20:00:00Z'),
    });

    expect(resultado.principal?.conteudo.id).toBe('CERTA');
  });

  it('APR-005: "gostei" fora da rec\u00eancia m\u00e9dia n\u00e3o conta', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { gostou: true, professor: 'Marina' }, 100),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { professor: 'Marina' }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos.some((item) => item.regra === 'APR-005')).toBe(false);
  });

  it('APR-005: um "gostei" em branco n\u00e3o conta como gostei', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { professor: 'Marina' }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { professor: 'Marina' }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos.some((item) => item.regra === 'APR-005')).toBe(false);
  });

  it('APR-006: tr\u00eas repeti\u00e7\u00f5es volunt\u00e1rias do mesmo conte\u00fado pesam a favor dele', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(3, { conteudoId: 'REPETIDA' }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { id: 'REPETIDA' }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-006', pontos: 2 }));
  });

  it('APR-006: duas repeti\u00e7\u00f5es ainda n\u00e3o ensinam nada', () => {
    const contexto = contextoDeTeste({ historico: concluidas(2, { conteudoId: 'REPETIDA' }) });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { id: 'REPETIDA' }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos.some((item) => item.regra === 'APR-006')).toBe(false);
  });

  it('APR-006: a prefer\u00eancia pelo repetido n\u00e3o bloqueia a progress\u00e3o da trilha', () => {
    // "N\u00e3o bloquear progress\u00e3o" (aba 06). O +2 do repetido \u00e9 menor que o +10
    // que o APR-007 d\u00e1 \u00e0 continuidade, e esse ordenamento \u00e9 o que garante a regra.
    expect(CONFIG_V1.aprendizado.efeitos['APR-006']).toBeLessThan(CONFIG_V1.aprender.bonusTrilha);
  });

  it('APR-008: cinco "melhor" pesam a favor das caracter\u00edsticas daquelas pr\u00e1ticas', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { comparacao: 'melhor', caracteristicas: CALMA }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { caracteristicas: CALMA }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-008', pontos: 3 }));
  });

  it('APR-008: cinco "pior" pesam contra as mesmas caracter\u00edsticas', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { comparacao: 'pior', caracteristicas: CALMA }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { caracteristicas: CALMA }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos).toContainEqual(expect.objectContaining({ regra: 'APR-008', pontos: -3 }));
  });

  it('APR-008: o motivo \u00e9 observacional e n\u00e3o afirma causa', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { comparacao: 'melhor', caracteristicas: CALMA }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { caracteristicas: CALMA }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );
    const motivo = pontos.find((item) => item.regra === 'APR-008')?.motivo ?? '';

    expect(motivo).toMatch(/.+/);
    expect(motivo).not.toMatch(/reduz|melhora a|cura|alivia|trata|porque|gra\u00e7as a|por causa/i);
  });

  it('APR-008: "igual" n\u00e3o move nada', () => {
    const contexto = contextoDeTeste({
      historico: concluidas(5, { comparacao: 'igual', caracteristicas: CALMA }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { caracteristicas: CALMA }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );

    expect(pontos.some((item) => item.regra === 'APR-008')).toBe(false);
  });

  it('MOT-20: a soma dos modificadores de aprendizado respeita o teto', () => {
    // Cinco regras acionadas ao mesmo tempo somam 17 pontos crus. O teto da
    // aba 06 existe para o aprendizado n\u00e3o passar o peso do estado do dia.
    const contexto = contextoDeTeste({
      historico: concluidas(6, {
        conteudoId: 'TUDO',
        duracaoMin: 25,
        intensidadePercebida: 'leve-demais',
        gostou: true,
        professor: 'Marina',
        comparacao: 'melhor',
        caracteristicas: CALMA,
      }),
      checkin: { tempo: 30 },
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(25, {
        id: 'TUDO',
        professor: 'Marina',
        demandaFisica: 4,
        caracteristicas: CALMA,
      }),
      contexto,
      CONFIG_V1,
      'livre',
      HOJE,
    );
    const soma = pontos.reduce((total, item) => total + item.pontos, 0);

    expect(pontos.length).toBeGreaterThanOrEqual(5);
    expect(soma).toBeGreaterThan(0);
    expect(soma).toBeLessThanOrEqual(CONFIG_V1.aprendizado.tetoDaSoma);
  });

  it('MOT-20: zerar o efeito na config desliga a regra', () => {
    const config = {
      ...CONFIG_V1,
      aprendizado: {
        ...CONFIG_V1.aprendizado,
        efeitos: { ...CONFIG_V1.aprendizado.efeitos, 'APR-005': 0 },
      },
    };
    const contexto = contextoDeTeste({
      historico: concluidas(5, { gostou: true, professor: 'Marina' }),
    });

    const pontos = modificadoresDeAprendizado(
      praticaDe(30, { professor: 'Marina' }),
      contexto,
      config,
      'livre',
      HOJE,
    );

    expect(pontos.some((item) => item.regra === 'APR-005')).toBe(false);
  });
});
