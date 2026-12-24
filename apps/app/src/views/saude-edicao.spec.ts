import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A etapa de saúde aberta a partir de Eu (EU-04).
 *
 * A mesma tela serve ao cadastro e à edição. A diferença: quem já tem conta
 * chega com as condições que marcou, e salvar manda para a API em vez de
 * seguir para o próximo passo do cadastro — senão o "Rever minhas condições"
 * de Eu abriria uma tela em branco e jogaria a pessoa no onboarding.
 */

const push = vi.fn();
const back = vi.fn();
const rota = { query: {} as Record<string, string> };

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
  useRoute: () => rota,
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class extends Error {},
}));

import SaudePage from './SaudePage.vue';
import { limparRespostas, respostas } from '@/servicos/respostas';

function montar() {
  return mount(SaudePage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

beforeEach(async () => {
  chamar.mockReset().mockResolvedValue({ condicoes: [] });
  push.mockReset();
  rota.query = {};
  await limparRespostas();
});

describe('Saúde no cadastro', () => {
  it('não busca nada na API e segue para o próximo passo', async () => {
    const tela = montar();
    await flushPromises();

    expect(chamar).not.toHaveBeenCalled();

    await tela.find('[data-campo="ansiedade"]').setValue(true);
    await tela.find('[data-acao="continuar"]').trigger('click');
    await flushPromises();

    expect(respostas.saude).toEqual({ condicoes: ['ansiedade'] });
    expect(push).toHaveBeenCalledWith('/onboarding/ayurveda');
  });
});

describe('Saúde em edição (EU-04)', () => {
  beforeEach(() => {
    rota.query = { editar: '1' };
  });

  it('abre com o que já estava marcado', async () => {
    chamar.mockResolvedValue({ condicoes: ['ansiedade', 'glaucoma'] });

    const tela = montar();
    await flushPromises();

    expect((tela.find('[data-campo="ansiedade"]').element as HTMLInputElement).checked).toBe(true);
    expect((tela.find('[data-campo="diabetes"]').element as HTMLInputElement).checked).toBe(false);
  });

  it('salvar manda para a API e volta para Eu', async () => {
    chamar.mockResolvedValue({ condicoes: [] });

    const tela = montar();
    await flushPromises();

    await tela.find('[data-campo="hipertensao"]').setValue(true);
    await tela.find('[data-acao="continuar"]').trigger('click');
    await flushPromises();

    const escrita = chamar.mock.calls.find(
      ([caminho, opcoes]) =>
        String(caminho) === '/onboarding/saude' &&
        (opcoes as { metodo?: string } | undefined)?.metodo === 'PUT',
    );
    expect(escrita).toBeDefined();
    expect((escrita?.[1] as { corpo: { condicoes: string[] } }).corpo.condicoes).toEqual([
      'hipertensao',
    ]);
    expect(push).toHaveBeenCalledWith('/tabs/eu/editar');
  });

  it('em edição não há barra de passos nem "Pular"', async () => {
    const tela = montar();
    await flushPromises();

    // Quem já tem conta não está no meio de um cadastro: mostrar "Passo 3 de
    // 6" e um "Pular" que leva à criação de conta seria mentir sobre onde a
    // pessoa está.
    expect(tela.find('[data-acao="pular"]').exists()).toBe(false);
    expect(tela.text()).not.toContain('Passo 3 de 6');
  });
});
