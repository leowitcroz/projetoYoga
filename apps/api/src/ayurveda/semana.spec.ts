import { describe, expect, it } from 'vitest';
import { semanaDe } from './semana.js';

/**
 * A semana do check-in semanal de Ayurveda (AYV-02).
 *
 * A semana ISO, e não "sete dias desde a última resposta": quem responde no
 * domingo e de novo na segunda está falando de duas semanas, e quem responde
 * segunda e quarta está corrigindo a mesma.
 */
describe('semanaDe', () => {
  it('a semana é a ISO, de segunda a domingo', () => {
    expect(semanaDe('2026-12-21')).toBe('2026-W52');
    expect(semanaDe('2026-12-27')).toBe('2026-W52');
    expect(semanaDe('2026-12-28')).toBe('2026-W53');
  });

  it('Review Focus 2: a virada do ano não repete nem pula semana', () => {
    expect(semanaDe('2027-01-03')).toBe('2026-W53');
    expect(semanaDe('2027-01-04')).toBe('2027-W01');
  });

  it('janeiro que começa no meio da semana ainda é a semana 1', () => {
    // 1º de janeiro de 2026 é quinta: a semana que o contém é a 2026-W01.
    expect(semanaDe('2026-01-01')).toBe('2026-W01');
  });

  it('não depende do fuso de quem roda o teste', () => {
    // `new Date('2026-12-21')` é meia-noite UTC: em qualquer fuso a oeste de
    // Greenwich, lido como hora local, seria ainda dia 20 — um domingo, e a
    // semana sairia errada por um.
    expect(semanaDe('2026-12-21')).toBe(semanaDe('2026-12-25'));
  });
});
