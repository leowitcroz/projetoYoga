import { describe, expect, it } from 'vitest';
import { calcularProgresso, type LinhasDoProgresso } from './progresso.js';

describe('calcularProgresso (EU-01)', () => {
  const vazio: LinhasDoProgresso = {
    eventos: [],
    aulas: 0,
    receitas: 0,
    frequenciaDesejada: null,
  };

  it('sem nada feito, devolve zeros e a meta padrão', () => {
    expect(calcularProgresso(vazio, '2026-12-24', 3)).toEqual({
      praticas: 0,
      diasSeguidos: 0,
      minutosTotais: 0,
      aulasConcluidas: 0,
      receitasSalvas: 0,
      semana: { feitas: 0, meta: 3 },
    });
  });

  it('conta dias seguidos para trás a partir de hoje e para no primeiro buraco', () => {
    const eventos = [
      { dia: '2026-12-24', duracaoMin: 20 },
      { dia: '2026-12-23', duracaoMin: 30 },
      { dia: '2026-12-21', duracaoMin: 15 },
    ];
    const r = calcularProgresso({ ...vazio, eventos }, '2026-12-24', 3);
    expect(r.diasSeguidos).toBe(2);
    expect(r.minutosTotais).toBe(65);
    expect(r.praticas).toBe(3);
  });

  it('praticou ontem e ainda não hoje: a ofensiva não zera', () => {
    // JOR-002 manda "sem punição por falha". Zerar às 00h01 de quem praticou
    // ontem à noite é punir por não ter praticado ainda.
    const eventos = [{ dia: '2026-12-23', duracaoMin: 20 }];
    expect(calcularProgresso({ ...vazio, eventos }, '2026-12-24', 3).diasSeguidos).toBe(1);
  });

  it('a semana começa na segunda e não depende do fuso do servidor', () => {
    const eventos = [
      { dia: '2026-12-21', duracaoMin: 20 }, // segunda
      { dia: '2026-12-20', duracaoMin: 20 }, // domingo anterior
    ];
    expect(calcularProgresso({ ...vazio, eventos }, '2026-12-24', 3).semana.feitas).toBe(1);
  });

  it('a meta do perfil vence a padrão', () => {
    const r = calcularProgresso({ ...vazio, frequenciaDesejada: 5 }, '2026-12-24', 3);
    expect(r.semana.meta).toBe(5);
  });

  it('duas práticas no mesmo dia contam uma vez para a ofensiva', () => {
    const eventos = [
      { dia: '2026-12-24', duracaoMin: 20 },
      { dia: '2026-12-24', duracaoMin: 10 },
    ];
    const r = calcularProgresso({ ...vazio, eventos }, '2026-12-24', 3);
    expect(r.diasSeguidos).toBe(1);
    expect(r.praticas).toBe(2);
  });
});
