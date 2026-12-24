import { describe, expect, it } from 'vitest';
import { cabeRevisao } from './revisao-de-objetivo.js';

/**
 * EU-03 — "Seu objetivo principal continua sendo…?"
 *
 * A Matriz diz "entre 30 e 45 dias". O que ela não diz, e o código precisa
 * decidir, é o que acontece **depois** dos 45: quem não abriu o app por dois
 * meses não perdeu a revisão, perdeu o aviso. A janela é quando a pergunta
 * começa, não quando ela expira.
 */
describe('cabeRevisao (EU-03)', () => {
  it('antes de 30 dias, não pergunta', () => {
    expect(cabeRevisao({ criadoEm: '2026-12-01', objetivoRevisadoEm: null }, '2026-12-20')).toBe(
      false,
    );
  });

  it('no trigésimo dia, pergunta', () => {
    expect(cabeRevisao({ criadoEm: '2026-11-05', objetivoRevisadoEm: null }, '2026-12-05')).toBe(
      true,
    );
  });

  it('entre 30 e 45 dias, pergunta', () => {
    expect(cabeRevisao({ criadoEm: '2026-11-01', objetivoRevisadoEm: null }, '2026-12-05')).toBe(
      true,
    );
  });

  it('respondida, não volta no dia seguinte', () => {
    expect(
      cabeRevisao({ criadoEm: '2026-11-01', objetivoRevisadoEm: '2026-12-05' }, '2026-12-06'),
    ).toBe(false);
  });

  it('nem some para sempre: 30 dias depois da resposta, volta', () => {
    expect(
      cabeRevisao({ criadoEm: '2026-11-01', objetivoRevisadoEm: '2026-12-05' }, '2027-01-10'),
    ).toBe(true);
  });

  it('passados os 45 dias sem resposta, continua perguntando', () => {
    expect(cabeRevisao({ criadoEm: '2026-10-01', objetivoRevisadoEm: null }, '2026-12-24')).toBe(
      true,
    );
  });

  it('sem perfil, não pergunta nada', () => {
    // Quem não tem objetivo principal não tem o que revisar: a pergunta
    // "continua sendo…?" não tem sujeito.
    expect(cabeRevisao(null, '2026-12-24')).toBe(false);
  });
});
