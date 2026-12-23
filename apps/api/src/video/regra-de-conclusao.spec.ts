import { describe, expect, it } from 'vitest';
import {
  concluiuPeloTempo,
  duracaoPlausivel,
  limparTempo,
  ondeRetomar,
  SEGUNDOS_DE_RECUO,
} from './regra-de-conclusao.js';

describe('concluiuPeloTempo (EDU-07)', () => {
  it('conclui ao chegar nos 90%', () => {
    expect(concluiuPeloTempo(540, 600)).toBe(true);
    expect(concluiuPeloTempo(600, 600)).toBe(true);
  });

  it('não conclui um segundo antes dos 90%', () => {
    expect(concluiuPeloTempo(539, 600)).toBe(false);
  });

  it('não conclui no começo', () => {
    expect(concluiuPeloTempo(0, 600)).toBe(false);
  });

  /**
   * Este é o caso que justifica a função existir: sem ele, toda aula seria
   * concluída no primeiro envio de progresso, porque 0 >= 0 * 0,9.
   */
  it('duração desconhecida não conclui nada', () => {
    expect(concluiuPeloTempo(0, 0)).toBe(false);
    expect(concluiuPeloTempo(999, 0)).toBe(false);
  });

  it('duração infinita não conclui nada', () => {
    expect(concluiuPeloTempo(10, Number.POSITIVE_INFINITY)).toBe(false);
    expect(duracaoPlausivel(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe('ondeRetomar', () => {
  it('recua alguns segundos de quem parou no meio', () => {
    expect(ondeRetomar(300, 600)).toBe(300 - SEGUNDOS_DE_RECUO);
  });

  it('não recua para antes do começo', () => {
    expect(ondeRetomar(2, 600)).toBe(0);
  });

  it('quem já viu até o fim recomeça do zero, não no último quadro', () => {
    expect(ondeRetomar(600, 600)).toBe(0);
    expect(ondeRetomar(545, 600)).toBe(0);
  });

  it('sem duração conhecida, ainda assim retoma de onde parou', () => {
    expect(ondeRetomar(120, 0)).toBe(120 - SEGUNDOS_DE_RECUO);
  });
});

describe('limparTempo', () => {
  it('arredonda para baixo', () => {
    expect(limparTempo(12.9, 600)).toBe(12);
  });

  it('não passa da duração', () => {
    expect(limparTempo(900, 600)).toBe(600);
  });

  it('tempo negativo ou inválido vira zero', () => {
    expect(limparTempo(-5, 600)).toBe(0);
    expect(limparTempo(Number.NaN, 600)).toBe(0);
    expect(limparTempo(Number.POSITIVE_INFINITY, 600)).toBe(0);
  });

  it('sem duração conhecida, guarda o tempo como veio', () => {
    expect(limparTempo(42.7, 0)).toBe(42);
  });
});
