import { describe, expect, it } from 'vitest';

import { foiConcluida } from './historico.js';

/**
 * O que conta como prática feita.
 *
 * Desde o F6.3 o histórico que chega ao motor traz também o que foi
 * interrompido, porque o APR-002 aprende justamente com isso. Oito lugares do
 * motor contam linhas do histórico, e para eles a pergunta é outra: a pessoa
 * praticou ou não praticou?
 */
describe('foiConcluida', () => {
  it('conta a prática concluída', () => {
    expect(foiConcluida({ conteudoId: 'A', dia: '2026-12-01', evento: 'CONCLUIDA' })).toBe(true);
  });

  it('conta a linha antiga, sem evento — é o histórico de antes da Fase 6', () => {
    expect(foiConcluida({ conteudoId: 'A', dia: '2026-12-01' })).toBe(true);
  });

  it('não conta a prática interrompida', () => {
    expect(foiConcluida({ conteudoId: 'A', dia: '2026-12-01', evento: 'INTERROMPIDA' })).toBe(
      false,
    );
  });

  it('conta a repetição voluntária: a prática foi inteira', () => {
    // `REPETIDA` é quem praticou de novo de propósito (PRA-06), e só a
    // interrupção carrega tempo parcial. Tratá-la como não-conclusão apagava
    // a segunda prática do dia da meta semanal e do APR-006, cuja linha na
    // Matriz é literalmente "Repetição voluntária".
    expect(foiConcluida({ conteudoId: 'A', dia: '2026-12-01', evento: 'REPETIDA' })).toBe(true);
  });

  it('não conta a troca: a pessoa recusou a prática', () => {
    expect(foiConcluida({ conteudoId: 'A', dia: '2026-12-01', evento: 'TROCADA' })).toBe(false);
  });
});
