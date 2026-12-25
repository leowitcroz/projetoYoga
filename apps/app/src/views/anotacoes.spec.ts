import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * "Minhas anotações" (P-06).
 *
 * A política de privacidade já publicada promete guardar "textos que você
 * escreve em Minhas anotações", e até aqui não havia onde escrever.
 *
 * O que estes testes guardam: escrever, reler, reescrever e apagar — e que a
 * tela não cobre nada de quem não escreveu nada (seção 9).
 */

const push = vi.fn();
const back = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
  useRoute: () => ({ query: {} }),
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class extends Error {},
}));

import AnotacoesPage from './AnotacoesPage.vue';

interface Anotada {
  id: string;
  dia: string;
  conteudoId: string | null;
  texto: string;
}

const UMA: Anotada = {
  id: 'N-1',
  dia: '2026-12-25',
  conteudoId: null,
  texto: 'A respiração ficou mais longa hoje.',
};

async function montar(lista: Anotada[]) {
  chamar.mockImplementation(async (caminho: string, opcoes?: { metodo?: string }) => {
    if (caminho.startsWith('/eu/anotacoes') && (opcoes?.metodo ?? 'GET') === 'GET') return lista;
    if (opcoes?.metodo === 'PUT') return { ...UMA, id: 'N-2', texto: 'Nova.' };
    return { apagada: true };
  });

  const tela = mount(AnotacoesPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
        MarcaDoTopo: { template: '<div />' },
      },
    },
  });

  await flushPromises();
  return tela;
}

function chamadas(metodo: string) {
  return chamar.mock.calls.filter(([, opcoes]) => (opcoes?.metodo ?? 'GET') === metodo);
}

describe('Minhas anotações', () => {
  beforeEach(() => {
    chamar.mockReset();
    push.mockClear();
  });

  it('P-06: a tela lista o que a pessoa escreveu', async () => {
    const tela = await montar([UMA]);

    expect(tela.text()).toContain('A respiração ficou mais longa hoje.');
  });

  it('P-06: escrever salva e a anotação entra na lista', async () => {
    const tela = await montar([]);

    await tela.find('textarea[name=texto]').setValue('Nova.');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(chamadas('PUT')[0]![1].corpo).toMatchObject({ texto: 'Nova.' });
    expect(tela.text()).toContain('Nova.');
  });

  it('P-06: salvar sem texto não chama a API', async () => {
    const tela = await montar([]);

    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(chamadas('PUT')).toHaveLength(0);
  });

  it('P-06: reescrever manda o id da anotação, e não cria outra', async () => {
    const tela = await montar([UMA]);

    await tela.find('[data-nota="N-1"] [data-acao="editar"]').trigger('click');
    await tela.find('textarea[name=texto]').setValue('Reescrita.');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(chamadas('PUT')[0]![1].corpo).toMatchObject({ id: 'N-1', texto: 'Reescrita.' });
  });

  it('P-06: apagar tira a anotação da tela', async () => {
    const tela = await montar([UMA]);

    await tela.find('[data-nota="N-1"] [data-acao="apagar"]').trigger('click');
    await flushPromises();

    expect(chamadas('DELETE')[0]![0]).toBe('/eu/anotacoes/N-1');
    expect(tela.text()).not.toContain('A respiração ficou mais longa hoje.');
  });

  it('seção 9: quem não escreveu nada é convidado, não cobrado', async () => {
    const tela = await montar([]);

    expect(tela.text()).toMatch(/quando quiser|se quiser|fica guardado/i);
    expect(tela.text()).not.toMatch(/voc[êe] (ainda )?n[ãa]o escreveu|deveria|precisa/i);
  });
});
