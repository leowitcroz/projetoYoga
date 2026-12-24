import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Refazer a avaliação ayurvédica (AYV-04).
 *
 * É a mesma tela do passo 4 do cadastro, com `?refazer=1`: mesmas perguntas,
 * mesmos ícones, mesmo texto de que isto é estimativa e não laudo. O que muda
 * é para onde a resposta vai — no cadastro fica no aparelho até a conta
 * existir; refazendo, vai direto para a API.
 */

const push = vi.fn();
const back = vi.fn();
const consulta = { refazer: '' as string | undefined };

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
  useRoute: () => ({ query: consulta }),
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import AyurvedaPage from './AyurvedaPage.vue';

function montar() {
  return mount(AyurvedaPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

function enviado(): Record<string, unknown> | undefined {
  const put = chamar.mock.calls.find(
    ([, opcoes]) => (opcoes as { metodo?: string } | undefined)?.metodo === 'PUT',
  );
  return put?.[1]?.corpo as Record<string, unknown> | undefined;
}

describe('Avaliação ayurvédica (AYV-04)', () => {
  beforeEach(() => {
    localStorage.clear();
    push.mockReset();
    chamar.mockReset().mockResolvedValue({ constituicao: 'pitta', estadoAtual: 'leve' });
    consulta.refazer = undefined;
  });

  it('AYV-04: refazendo, a tela abre com o que já estava marcado', async () => {
    consulta.refazer = '1';

    const tela = montar();
    await flushPromises();

    expect(tela.find('.dosha.pitta').classes()).toContain('marcada');
    // E não fala em "passo 4 de 6": quem refaz não está no cadastro.
    expect(tela.text()).not.toContain('Passo 4 de 6');
    expect(tela.find('.pular').exists()).toBe(false);
  });

  it('AYV-04: salvar manda para a API e volta para Meu Ayurveda', async () => {
    consulta.refazer = '1';

    const tela = montar();
    await flushPromises();

    await tela.findAll('.dosha')[2]?.find('input').setValue();
    await tela.find('.continuar').trigger('click');
    await flushPromises();

    expect(enviado()).toMatchObject({ constituicao: 'kapha' });
    expect(push).toHaveBeenCalledWith('/tabs/ayurveda/meu');
  });

  it('no cadastro, nada vai para a API e o fluxo segue', async () => {
    const tela = montar();
    await flushPromises();

    expect(chamar).not.toHaveBeenCalled();

    await tela.findAll('.dosha')[0]?.find('input').setValue();
    await tela.find('.continuar').trigger('click');
    await flushPromises();

    expect(chamar).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('/onboarding/preferencias');
  });
});
