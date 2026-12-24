import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeuAyurveda } from '@/servicos/ayurveda';

/**
 * "Meu Ayurveda" (AYV-01, AYV-02, AYV-04).
 *
 * O que estes testes guardam: a tela separa o que a Matriz separa — a
 * constituição declarada e a tendência de hoje — e não transforma contagem de
 * sinais em porcentagem (AYU-001).
 */

const push = vi.fn();
const back = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import MeuAyurvedaPage from './MeuAyurvedaPage.vue';

function montar(meu: MeuAyurveda) {
  chamar.mockResolvedValue(meu);

  return mount(MeuAyurvedaPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

describe('Meu Ayurveda (AYV-01)', () => {
  beforeEach(() => {
    push.mockReset();
    chamar.mockReset();
  });

  it('AYV-01: mostra a prakṛti e a tendência sem número quebrado', async () => {
    const tela = montar({
      prakriti: 'vata',
      tendencia: { dosha: 'kapha', sinais: ['AYU-006', 'AYU-009'] },
      respondidoNaSemana: false,
    });
    await flushPromises();

    expect(tela.find('[data-campo="prakriti"]').text()).toContain('Vāta');
    expect(tela.find('[data-campo="tendencia"]').text()).toContain('Kapha');
    expect(tela.find('[data-campo="tendencia"]').text()).toContain('2 sinais');
    expect(tela.text()).toMatch(/leitura tradicional/i);
    expect(tela.text()).not.toMatch(/%/);
  });

  it('AYU-001: um sinal só é "1 sinal", e não "1 sinais"', async () => {
    const tela = montar({
      prakriti: 'vata',
      tendencia: { dosha: 'pitta', sinais: ['AYU-004'] },
      respondidoNaSemana: true,
    });
    await flushPromises();

    expect(tela.find('[data-campo="tendencia"]').text()).toContain('1 sinal');
    expect(tela.find('[data-campo="tendencia"]').text()).not.toContain('1 sinais');
  });

  it('AYV-01: sem tendência, a tela diz isso em vez de inventar uma', async () => {
    const tela = montar({ prakriti: 'vata', tendencia: null, respondidoNaSemana: true });
    await flushPromises();

    expect(tela.find('[data-campo="tendencia"]').text()).toMatch(/nenhum sinal|sem sinais/i);
  });

  it('AYV-01: quem pulou o passo 4 é convidado a responder, não rotulado', async () => {
    const tela = montar({ prakriti: null, tendencia: null, respondidoNaSemana: false });
    await flushPromises();

    expect(tela.find('[data-campo="prakriti"]').text()).not.toMatch(/Vāta|Pitta|Kapha/);
    expect(tela.find('[data-acao="refazer"]').text()).toMatch(/responder|fazer/i);
  });

  it('AYV-04: oferece refazer a avaliação', async () => {
    const tela = montar({ prakriti: 'vata', tendencia: null, respondidoNaSemana: true });
    await flushPromises();

    await tela.find('[data-acao="refazer"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/onboarding/ayurveda?refazer=1');
  });

  it('AYV-02: o convite do semanal some depois de respondido', async () => {
    const respondido = montar({ prakriti: 'vata', tendencia: null, respondidoNaSemana: true });
    await flushPromises();
    expect(respondido.find('[data-acao="checkin-semanal"]').exists()).toBe(false);

    const pendente = montar({ prakriti: 'vata', tendencia: null, respondidoNaSemana: false });
    await flushPromises();
    await pendente.find('[data-acao="checkin-semanal"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/tabs/ayurveda/semanal');
  });
});
