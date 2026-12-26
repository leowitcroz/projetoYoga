import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Feedback de depois da prática (PRA-05) e eventos de uso (PRA-06).
 *
 * As três perguntas são opcionais: quem abre a tela e toca em "Pular" está
 * respondendo, e não abandonando um formulário. Os textos das opções são os
 * que o PRA-05 fixa, letra por letra.
 */

const push = vi.fn();
const back = vi.fn();
const chamar = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
  useRoute: () => ({ params: { id: 'PRA-01' }, query: {} }),
}));

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import FeedbackPage from './FeedbackPage.vue';
import { checkin } from '@/servicos/checkin-do-dia';

function montar() {
  return mount(FeedbackPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

/** O corpo que a tela mandou para `/praticas/:id/feedback`. */
function corpoDoFeedback(): Record<string, unknown> | undefined {
  const envio = chamar.mock.calls.find(([caminho]) => String(caminho).endsWith('/feedback'));
  return (envio?.[1] as { corpo?: Record<string, unknown> } | undefined)?.corpo;
}

describe('Feedback pós-prática', () => {
  beforeEach(() => {
    push.mockClear();
    back.mockClear();
    chamar.mockReset();
    chamar.mockResolvedValue({});
    checkin.dia = '2026-12-24';
  });

  it('PRA-05: usa exatamente os textos das opções do requisito', async () => {
    const tela = montar();
    await flushPromises();

    const rotulos = tela.findAll('[data-opcao]').map((item) => item.text());
    expect(rotulos).toEqual([
      'Muito leve',
      'Na medida',
      'Intensa',
      'Gostei',
      'Melhor',
      'Igual',
      'Pior',
    ]);
  });

  it('PRA-05: as três respostas são opcionais', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-acao="pular"]').trigger('click');
    await flushPromises();

    // Pular manda o feedback com o dia e nada mais: é uma resposta, e a API
    // precisa saber que a pessoa foi perguntada.
    expect(corpoDoFeedback()).toEqual({ dia: '2026-12-24' });
    expect(push).toHaveBeenCalledWith('/tabs/hoje');
  });

  it('PRA-05: manda intensidade, gostei e comparação', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-opcao="na-medida"]').trigger('click');
    await tela.find('[data-opcao="gostei"]').trigger('click');
    await tela.find('[data-opcao="melhor"]').trigger('click');
    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    expect(corpoDoFeedback()).toEqual({
      dia: '2026-12-24',
      intensidadePercebida: 'na-medida',
      gostou: true,
      comparacao: 'melhor',
    });
  });

  it('PRA-05: tocar duas vezes na mesma opção a desmarca', async () => {
    // Sem isto, quem toca por engano não tem como voltar ao "não respondi" —
    // e o requisito diz que não responder é uma opção.
    const tela = montar();
    await flushPromises();

    await tela.find('[data-opcao="gostei"]').trigger('click');
    await tela.find('[data-opcao="gostei"]').trigger('click');
    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    expect(corpoDoFeedback()).toEqual({ dia: '2026-12-24' });
  });

  it('PRA-06: concluir registra o evento antes de abrir o feedback', async () => {
    // A API recusa feedback sem conclusão registrada, então a ordem importa.
    const tela = montar();
    await flushPromises();

    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    const caminhos = chamar.mock.calls.map(([caminho]) => String(caminho));
    expect(caminhos).toEqual(['/praticas/PRA-01/eventos', '/praticas/PRA-01/feedback']);
    expect(chamar.mock.calls[0]?.[1]).toEqual({
      metodo: 'POST',
      // `hora` é o relógio do aparelho (CHK-02) e muda com quem roda o teste.
      corpo: { dia: '2026-12-24', hora: expect.any(Number), tipo: 'CONCLUIDA' },
    });
  });

  it('a pessoa não fica presa quando a API falha', async () => {
    chamar.mockRejectedValue(new Error('Sem internet'));

    const tela = montar();
    await flushPromises();

    await tela.find('[data-acao="enviar"]').trigger('click');
    await flushPromises();

    expect(tela.text()).toContain('Sem internet');
    // O botão volta a funcionar: feedback perdido não é motivo para a tela
    // travar em cima da pessoa.
    expect(tela.find('[data-acao="enviar"]').attributes('disabled')).toBeUndefined();
  });
});
