import type { PraticaRealizada } from '@life/shared';
import { describe, expect, it } from 'vitest';

import { observarJornada } from './observacoes.js';

/**
 * "Minha jornada" (EU-02).
 *
 * O motor observa; a tela escreve. É a mesma divisão da camada de jornada, e
 * pela mesma razão: nenhuma frase sai daqui, então a seção 9 — nunca afirmar
 * causa, nunca cobrar — fica verificável num lugar só, que é a tela.
 */

const HOJE = '2026-12-26';
const MINIMO = 5;

function diasAntes(dias: number): string {
  return new Date(Date.UTC(2026, 11, 26) - dias * 86_400_000).toISOString().slice(0, 10);
}

function concluidas(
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

describe('EU-02 — Minha jornada', () => {
  it('EU-02: a duração que mais aparece vira observação', () => {
    const observacoes = observarJornada(concluidas(6, { duracaoMin: 25 }), HOJE, MINIMO);

    expect(observacoes).toContainEqual({ id: 'OBS-duracao', valor: '20-30', ocorrencias: 6 });
  });

  it('EU-02: o horário que mais aparece vira observação', () => {
    const observacoes = observarJornada(concluidas(5, { hora: 20 }), HOJE, MINIMO);

    expect(observacoes).toContainEqual(
      expect.objectContaining({ id: 'OBS-horario', valor: 'noite' }),
    );
  });

  it('EU-02: a modalidade mais praticada vira observação', () => {
    const observacoes = observarJornada(concluidas(5, { modalidade: 'yin' }), HOJE, MINIMO);

    expect(observacoes).toContainEqual(
      expect.objectContaining({ id: 'OBS-modalidade', valor: 'yin' }),
    );
  });

  it('EU-02: a constância das últimas quatro semanas vira observação', () => {
    const observacoes = observarJornada(concluidas(9), HOJE, MINIMO);

    expect(observacoes).toContainEqual(
      expect.objectContaining({ id: 'OBS-constancia', valor: '9' }),
    );
  });

  it('EU-02: a retomada depois de uma pausa é observada', () => {
    // Pausa de dez dias e volta ontem. A seção 9 não deixa cobrar o intervalo;
    // o que a tela faz com esta observação é dar as boas-vindas de volta.
    const historico = [...concluidas(5, {}, 1), ...concluidas(5, {}, 15)];

    const observacoes = observarJornada(historico, HOJE, MINIMO);

    expect(observacoes).toContainEqual(expect.objectContaining({ id: 'OBS-retomada' }));
  });

  it('EU-02: sem pausa nenhuma, não há retomada a observar', () => {
    const observacoes = observarJornada(concluidas(10), HOJE, MINIMO);

    expect(observacoes.some((item) => item.id === 'OBS-retomada')).toBe(false);
  });

  it('EU-02: histórico curto não vira observação nenhuma', () => {
    expect(observarJornada(concluidas(2, { duracaoMin: 25 }), HOJE, MINIMO)).toEqual([]);
  });

  it('EU-02: histórico vazio devolve lista vazia, e não erro', () => {
    expect(observarJornada([], HOJE, MINIMO)).toEqual([]);
  });

  it('EU-02: prática interrompida não entra nas observações', () => {
    // Observar o que a pessoa começou e não terminou viraria cobrança, que é
    // exatamente o que a seção 9 e o JOR-002 proíbem.
    const historico = concluidas(6, { duracaoMin: 25, evento: 'INTERROMPIDA' });

    expect(observarJornada(historico, HOJE, MINIMO)).toEqual([]);
  });

  it('EU-02: prática fora da janela de quatro semanas não entra', () => {
    expect(observarJornada(concluidas(6, { duracaoMin: 25 }, 40), HOJE, MINIMO)).toEqual([]);
  });

  it('EU-02: nenhuma observação sai sem o valor que a sustenta', () => {
    // Histórico sem duração nem modalidade: a constância ainda é observável,
    // mas nada pode sair com `valor` vazio, porque a tela escreveria uma frase
    // com um buraco no meio.
    const observacoes = observarJornada(concluidas(6), HOJE, MINIMO);

    for (const observacao of observacoes) {
      expect(observacao.valor).not.toBe('');
      expect(observacao.ocorrencias).toBeGreaterThan(0);
    }
  });

  it('OBS-retomada: quem pratica toda segunda não está voltando de lugar nenhum', () => {
    // Intervalo de exatamente 7 dias é rotina semanal, e não retomada. Chamar
    // "Que bom ter você de volta" quem nunca saiu é o app lendo mal a vida da
    // pessoa — toda semana, no mesmo lugar.
    const semanal = ['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22'].map((dia) => ({
      conteudoId: 'PRAT-001',
      dia,
      evento: 'CONCLUIDA' as const,
      duracaoMin: 20,
    }));

    const ids = observarJornada(semanal, '2026-12-23', 1).map((item) => item.id);

    expect(ids).not.toContain('OBS-retomada');
  });
});
