import { describe, expect, it } from 'vitest';
import { montarMeuAyurveda } from './meu-ayurveda.js';

/**
 * "Meu Ayurveda" (AYV-01).
 *
 * A tela mostra duas coisas que a Matriz separa: a **prakṛti**, que é a
 * constituição declarada no cadastro, e a **tendência de hoje**, que vem dos
 * sinais. Misturá-las seria dizer que a pessoa "virou" de dosha.
 */
describe('montarMeuAyurveda', () => {
  it('AYV-01: a prakṛti é a declarada, e a tendência vem dos sinais', () => {
    const meu = montarMeuAyurveda({
      constituicao: 'vata',
      sinais: [{ dosha: 'kapha', sinais: ['AYU-006', 'AYU-009'] }],
      respondidoNaSemana: false,
    });

    expect(meu.prakriti).toBe('vata');
    expect(meu.tendencia).toEqual({ dosha: 'kapha', sinais: ['AYU-006', 'AYU-009'] });
  });

  it('AYV-01: sem sinais, não inventa tendência', () => {
    const meu = montarMeuAyurveda({ constituicao: 'vata', sinais: [], respondidoNaSemana: true });

    expect(meu.tendencia).toBeNull();
    expect(meu.prakriti).toBe('vata');
  });

  it('AYV-01: quem pulou o passo 4 não ganha uma prakṛti inventada', () => {
    const meu = montarMeuAyurveda({
      constituicao: null,
      sinais: [{ dosha: 'kapha', sinais: ['AYU-006'] }],
      respondidoNaSemana: false,
    });

    expect(meu.prakriti).toBeNull();
    expect(meu.tendencia?.dosha).toBe('kapha');
  });

  it('empate: a constituição desempata, como no motor (AYU-001)', () => {
    const meu = montarMeuAyurveda({
      constituicao: 'pitta',
      sinais: [
        { dosha: 'vata', sinais: ['AYU-002'] },
        { dosha: 'pitta', sinais: ['AYU-004'] },
      ],
      respondidoNaSemana: false,
    });

    expect(meu.tendencia?.dosha).toBe('pitta');
  });

  it('AYU-001: nada de número com vírgula nem porcentagem', () => {
    const meu = montarMeuAyurveda({
      constituicao: 'vata',
      sinais: [{ dosha: 'kapha', sinais: ['AYU-006'] }],
      respondidoNaSemana: false,
    });

    expect(JSON.stringify(meu)).not.toMatch(/%|0\.\d/);
  });
});
