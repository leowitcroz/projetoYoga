import type { AprId } from '@life/shared';
import { describe, expect, it } from 'vitest';

import { CATALOGO_DE_TESTE } from './catalogo-de-teste.js';
import { CONFIG_V1 } from './configuracao.js';
import { ANA_T01 } from './contexto-de-teste.js';
import { simularSemanas } from './simulador.js';

/**
 * F6.6 — três semanas de uso sintético.
 *
 * O critério de saída da Fase 6 é que a simulação reproduza o storytelling da
 * Ana: prioridade maior para 20 min, noite e Hatha/Yoga Nidra, e a descoberta
 * continuando a aparecer. É o único teste do projeto que olha o motor ao longo
 * do tempo, e não num dia — e por isso é o que pega um aprendizado que só
 * funciona na primeira semana, ou que afunila o app até sobrar uma prática.
 */

const INICIO = '2026-12-01';

function simular() {
  return simularSemanas(ANA_T01, CATALOGO_DE_TESTE, CONFIG_V1, 3, INICIO);
}

function semana(dias: ReturnType<typeof simular>, numero: 1 | 2 | 3) {
  return dias.slice((numero - 1) * 7, numero * 7);
}

function duracaoMedia(dias: ReturnType<typeof simular>): number {
  const comPrincipal = dias.filter((dia) => dia.principal !== undefined);
  if (comPrincipal.length === 0) return 0;
  const soma = comPrincipal.reduce((total, dia) => total + (dia.principal?.duracaoMin ?? 0), 0);
  return soma / comPrincipal.length;
}

describe('F6.6 — a simulação de três semanas da Ana', () => {
  it('F6.6: devolve um dia por dia das três semanas', () => {
    expect(simular()).toHaveLength(21);
  });

  it('F6.6: todo dia recebe uma recomendação principal', () => {
    // Um dia sem principal é o app dizendo "não tenho nada para você hoje", e
    // três semanas é tempo bastante para isso aparecer se for possível.
    expect(simular().every((dia) => dia.principal !== undefined)).toBe(true);
  });

  it('F6.6: as práticas recomendadas cabem nos 20 minutos da Ana', () => {
    const tolerancia = 20 + CONFIG_V1.tempo.tolerancia;

    for (const dia of simular()) {
      expect(dia.principal?.duracaoMin ?? 0).toBeLessThanOrEqual(tolerancia);
    }
  });

  it('F6.6: a duração média não cresce da primeira para a terceira semana', () => {
    const dias = simular();

    expect(duracaoMedia(semana(dias, 3))).toBeLessThanOrEqual(duracaoMedia(semana(dias, 1)));
  });

  it('F6.6: Hatha e Yoga Nidra lideram as recomendações da Ana', () => {
    const dias = simular();
    const modalidades = dias
      .map((dia) => dia.principal?.modalidade)
      .filter((modalidade): modalidade is string => modalidade !== undefined);

    const preferidas = modalidades.filter((m) => m === 'hatha' || m === 'nidra').length;

    expect(preferidas).toBeGreaterThan(modalidades.length / 2);
  });

  it('F6.6: a descoberta continua aparecendo na terceira semana', () => {
    // A fatia de descoberta (MOT-07) existe para o app não virar bolha. Se o
    // aprendizado a engolisse, este é o teste que avisaria.
    const terceira = semana(simular(), 3);

    expect(terceira.some((dia) => dia.descoberta !== undefined)).toBe(true);
  });

  it('F6.6: as regras de aprendizado só aparecem depois das ocorrências mínimas', () => {
    const dias = simular();

    // O dia de índice `i` enxerga exatamente `i` práticas anteriores, porque a
    // simulação pratica todo dia. Então nenhuma regra pode estrear antes do
    // índice igual à sua ocorrência mínima. A janela é a configuração, e não a
    // semana: com mínimos de 3 a 5, as regras entram no meio da primeira.
    for (const [regra, minimo] of Object.entries(CONFIG_V1.aprendizado.ocorrenciasMinimas)) {
      const estreia = dias.findIndex((dia) => dia.regrasAprendizado.includes(regra as AprId));
      if (estreia === -1) continue;
      expect({ regra, estreia: estreia >= minimo }).toEqual({ regra, estreia: true });
    }

    expect(semana(dias, 3).some((dia) => dia.regrasAprendizado.length > 0)).toBe(true);
  });

  it('F6.6: a simulação é determinística — duas execuções dão o mesmo resultado', () => {
    expect(simular()).toEqual(simular());
  });

  it('F6.6: o aprendizado não afunila a terceira semana numa prática só', () => {
    // O freio de repetição (MOT-07) é desconto, não veto, e APR-006 até
    // premeia repetir: o motor pode sugerir a mesma prática dois ou três dias
    // seguidos quando a diferença de pontuação é grande. O que ele não pode é
    // fechar a terceira semana em volta de uma prática só — isso seria o
    // aprendizado engolindo a variedade.
    const terceira = semana(simular(), 3);
    const ids = terceira.map((dia) => dia.principal?.id);
    const distintas = new Set(ids);

    expect(distintas.size).toBeGreaterThan(1);

    const maiorFatia = Math.max(...[...distintas].map((id) => ids.filter((x) => x === id).length));
    expect(maiorFatia).toBeLessThanOrEqual(Math.ceil(terceira.length * 0.75));
  });

  it('F6.6: a descoberta do dia aponta para uma prática de verdade', () => {
    // A descoberta chega como `PraticaRecomendada`, e o conteúdo mora em
    // `.conteudo`. Ler o id um nível acima devolveria `undefined` sem quebrar
    // nenhum outro teste — o app mostraria um cartão sem destino.
    const comDescoberta = simular().filter((dia) => dia.descoberta !== undefined);

    expect(comDescoberta.length).toBeGreaterThan(0);
    expect(comDescoberta.every((dia) => (dia.descoberta?.id ?? '').length > 0)).toBe(true);
  });
});
