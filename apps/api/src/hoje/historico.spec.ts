import { describe, expect, it } from 'vitest';

import { paraHistorico, type EventoDoBanco, type PraticaDoBanco } from './historico.js';

/**
 * F6.3 — o histórico que a API entrega ao motor.
 *
 * Até a Fase 5 eram duas colunas: o id do conteúdo e o dia. O aprendizado
 * (MOT-20) lê duração, modalidade, professor, feedback e características, e
 * nada disso chegava ao motor — estava tudo no banco e nada atravessava.
 */

const PRATICA: PraticaDoBanco = {
  id: 'PRAT-001',
  trilhaId: 'TRILHA-01',
  ordemTrilha: 2,
  duracaoMin: 25,
  modalidade: 'hatha',
  professor: 'Marina',
  caracteristicas: { respiracaoCalma: 5, relaxamento: 4 },
};

function evento(ajustes: Partial<EventoDoBanco> = {}): EventoDoBanco {
  return {
    conteudoId: 'PRAT-001',
    dia: '2026-12-25',
    hora: 17,
    tipo: 'CONCLUIDA',
    gostou: null,
    intensidadePercebida: null,
    comparacao: null,
    criadoEm: new Date('2026-12-25T20:30:00Z'),
    ...ajustes,
  };
}

describe('F6.3 — o histórico entregue ao motor', () => {
  it('carrega duração, modalidade e professor da prática', () => {
    const [linha] = paraHistorico([evento()], [PRATICA]);

    expect(linha).toMatchObject({
      conteudoId: 'PRAT-001',
      dia: '2026-12-25',
      duracaoMin: 25,
      modalidade: 'hatha',
      professor: 'Marina',
      trilhaId: 'TRILHA-01',
      ordemTrilha: 2,
    });
  });

  it('carrega o feedback pós-prática, que é o sinal de APR-005 e APR-008', () => {
    const [linha] = paraHistorico(
      [evento({ gostou: true, intensidadePercebida: 'leve-demais', comparacao: 'melhor' })],
      [PRATICA],
    );

    expect(linha).toMatchObject({
      gostou: true,
      intensidadePercebida: 'leve-demais',
      comparacao: 'melhor',
    });
  });

  it('carrega as características da prática, que é onde o APR-008 atua', () => {
    const [linha] = paraHistorico([evento()], [PRATICA]);

    expect(linha?.caracteristicas).toEqual({
      intensidade: 0,
      mobilidade: 0,
      respiracaoCalma: 5,
      yogaNidra: 0,
      relaxamento: 4,
      ativacao: 0,
    });
  });

  it('APR-002: a interrupção entra no histórico, e marcada como interrupção', () => {
    const [linha] = paraHistorico([evento({ tipo: 'INTERROMPIDA' })], [PRATICA]);

    expect(linha?.evento).toBe('INTERROMPIDA');
  });

  it('a hora vem do aparelho de quem praticou, como o dia (CHK-02)', () => {
    // 20:30Z é 17h30 em BRT. Derivar a hora de `criadoEm` dava o relógio do
    // processo: uma API em UTC chamava de noite o que a pessoa fez à tarde, e o
    // mesmo banco dava resposta diferente conforme o `TZ` do host.
    const [linha] = paraHistorico([evento({ hora: 17 })], [PRATICA]);

    expect(linha?.hora).toBe(17);
  });

  it('evento sem hora não inventa uma: o histórico antigo não a tem', () => {
    const [linha] = paraHistorico([evento({ hora: null })], [PRATICA]);

    expect(linha?.hora).toBeUndefined();
  });

  it('prática que saiu do catálogo não derruba o histórico', () => {
    // Conteúdo apagado ou despublicado: a linha do evento continua lá. Antes
    // de ter `duracaoMin`, isto não importava; agora um `undefined` no meio da
    // conta do APR-001 seria uma regra decidindo com dado que não existe.
    const [linha] = paraHistorico([evento({ conteudoId: 'SUMIU' })], [PRATICA]);

    expect(linha).toMatchObject({ conteudoId: 'SUMIU', dia: '2026-12-25' });
    expect(linha?.duracaoMin).toBeUndefined();
    expect(linha?.caracteristicas).toBeUndefined();
  });

  it('não inventa feedback onde a pessoa não respondeu', () => {
    // PRA-05 diz que o feedback é opcional. `null` no banco vira ausente no
    // motor, nunca `false` nem "na medida".
    const [linha] = paraHistorico([evento()], [PRATICA]);

    expect(linha?.gostou).toBeUndefined();
    expect(linha?.intensidadePercebida).toBeUndefined();
    expect(linha?.comparacao).toBeUndefined();
  });
});
