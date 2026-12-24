import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O check-in semanal de Ayurveda (AYV-02).
 *
 * Pergunta só o que o diário não sabe: apetite, intestino e os sinais
 * predominantes. Sono e energia vêm do check-in de todo dia — perguntá-los de
 * novo aqui pediria à pessoa a mesma coisa duas vezes por semana.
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

import CheckinSemanalPage from './CheckinSemanalPage.vue';

function montar() {
  return mount(CheckinSemanalPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

/** O corpo do `PUT`, se é que houve. */
function enviado(): Record<string, unknown> | undefined {
  const put = chamar.mock.calls.find(
    ([, opcoes]) => (opcoes as { metodo?: string } | undefined)?.metodo === 'PUT',
  );
  return put?.[1]?.corpo as Record<string, unknown> | undefined;
}

describe('Check-in semanal de Ayurveda (AYV-02)', () => {
  beforeEach(() => {
    push.mockReset();
    chamar.mockReset().mockResolvedValue({ semana: '2026-W52' });
  });

  it('AYV-02: pergunta apetite, intestino e sinais — e nada de sono nem energia', async () => {
    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-pergunta="apetite"]').exists()).toBe(true);
    expect(tela.find('[data-pergunta="intestino"]').exists()).toBe(true);
    expect(tela.find('[data-pergunta="sinais"]').exists()).toBe(true);
    // Três, e só três: sono e energia aparecem no texto explicando que vêm do
    // diário, mas não como pergunta a responder de novo.
    expect(tela.findAll('[data-pergunta]')).toHaveLength(3);
    expect(tela.find('[data-pergunta="sono"]').exists()).toBe(false);
    expect(tela.find('[data-pergunta="energia"]').exists()).toBe(false);
  });

  it('AYV-02: Enviar só funciona com apetite e intestino respondidos', async () => {
    const tela = montar();
    await flushPromises();

    const enviar = tela.find('[data-acao="enviar"]');
    expect(enviar.attributes('disabled')).toBeDefined();

    await tela.find('[data-pergunta="apetite"] [data-opcao="intensa"]').trigger('click');
    expect(tela.find('[data-acao="enviar"]').attributes('disabled')).toBeDefined();

    await tela.find('[data-pergunta="intestino"] [data-opcao="solto"]').trigger('click');
    expect(tela.find('[data-acao="enviar"]').attributes('disabled')).toBeUndefined();
  });

  it('AYV-02: manda o que foi marcado e volta para a aba', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-pergunta="apetite"] [data-opcao="intensa"]').trigger('click');
    await tela.find('[data-pergunta="intestino"] [data-opcao="normal"]').trigger('click');
    await tela.find('[data-pergunta="sinais"] [data-opcao="azia"]').trigger('click');
    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    expect(enviado()).toMatchObject({ apetite: 'intensa', intestino: 'normal', sinais: ['azia'] });
    expect(push).toHaveBeenCalledWith('/tabs/ayurveda/meu');
  });

  it('AYV-02: nenhum sinal é resposta válida, e não trava o envio', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-pergunta="apetite"] [data-opcao="normal"]').trigger('click');
    await tela.find('[data-pergunta="intestino"] [data-opcao="normal"]').trigger('click');
    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    expect(enviado()).toMatchObject({ sinais: [] });
  });

  it('marcar duas vezes o mesmo sinal o desmarca', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-pergunta="sinais"] [data-opcao="calor"]').trigger('click');
    await tela.find('[data-pergunta="sinais"] [data-opcao="calor"]').trigger('click');
    await tela.find('[data-pergunta="apetite"] [data-opcao="normal"]').trigger('click');
    await tela.find('[data-pergunta="intestino"] [data-opcao="normal"]').trigger('click');
    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    expect(enviado()).toMatchObject({ sinais: [] });
  });
});
