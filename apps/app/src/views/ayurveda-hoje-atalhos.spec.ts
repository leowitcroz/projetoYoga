import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A porta de entrada de "Meu Ayurveda" (AYV-01).
 *
 * A aba mostra a orientação do dia; o perfil ayurvédico e o check-in semanal
 * ficam a um toque dela. Sem este atalho, as duas telas da Fase 5 existiriam
 * só na barra de endereços.
 */

const push = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import AyurvedaHojePage from './AyurvedaHojePage.vue';

function montar() {
  return mount(AyurvedaHojePage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
        MarcaDoTopo: { template: '<div />' },
        CapaDeOrientacao: { template: '<div />' },
      },
    },
  });
}

describe('Atalhos da aba Ayurveda', () => {
  beforeEach(() => {
    push.mockReset();
    chamar.mockReset().mockResolvedValue({
      dosha: 'vata',
      orientacao: {
        id: 'ORI-1',
        dosha: 'vata',
        titulo: 'Rotina que acalma',
        resumo: 'Comece devagar.',
        imagemUrl: null,
      },
      dica: null,
    });
  });

  it('AYV-01: leva a Meu Ayurveda', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-acao="meu-ayurveda"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/tabs/ayurveda/meu');
  });
});
