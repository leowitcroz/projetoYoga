import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {} }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

// `vi.mock` sobe para o topo do arquivo, antes de qualquer `const` — por isso
// o espião nasce dentro da fábrica e é lido depois pelo `vi.mocked`.
vi.mock('../servicos/receitas.js', async () => {
  const real =
    await vi.importActual<typeof import('../servicos/receitas.js')>('../servicos/receitas.js');
  return {
    ...real,
    criarReceita: vi.fn(async () => ({ id: 'REC-019' })),
    buscarReceita: vi.fn(),
    atualizarReceita: vi.fn(),
  };
});

vi.mock('../servicos/cozinha.js', () => ({
  listarTermos: vi.fn(async (tipo: string) =>
    tipo === 'categorias'
      ? [{ id: 'CAT-1', nome: 'Chás', slug: 'chas', ativo: true }]
      : [{ id: 'OBJ-1', nome: 'Digestão', slug: 'digestao', ativo: true }],
  ),
}));

import FichaDaReceita from './FichaDaReceita.vue';
import { criarReceita as criarReceitaReal } from '../servicos/receitas.js';

const criarReceita = vi.mocked(criarReceitaReal);

/** A ficha de receita do painel (ADM-07, COZ-01, COZ-02). */
describe('Ficha da receita', () => {
  beforeEach(() => criarReceita.mockClear());

  async function montarPreenchida(): Promise<VueWrapper> {
    const wrapper = mount(FichaDaReceita, { global: { stubs: { RouterLink: true } } });
    await flushPromises();

    await wrapper.find('input[name=titulo]').setValue('Chá de erva-doce');
    await wrapper.find('input[name=tempoMin]').setValue(10);
    await wrapper.find('select[name=categoriaId]').setValue('CAT-1');
    await wrapper.find('input[name=ingrediente-0]').setValue('1 colher de erva-doce');
    await wrapper.find('input[name=passo-0]').setValue('Ferver a água e abafar');
    await wrapper.find('textarea[name=nutricao]').setValue('A erva-doce contém anetol.');
    await wrapper
      .find('textarea[name=ayurveda]')
      .setValue('A tradição associa a erva-doce a vata.');

    return wrapper;
  }

  it('COZ-02: nutrição e Ayurveda são dois campos, não um', async () => {
    const wrapper = mount(FichaDaReceita, { global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(wrapper.find('textarea[name=nutricao]').exists()).toBe(true);
    expect(wrapper.find('textarea[name=ayurveda]').exists()).toBe(true);
  });

  it('COZ-01: recusa salvar sem categoria, sem chamar a API', async () => {
    const wrapper = await montarPreenchida();
    await wrapper.find('select[name=categoriaId]').setValue('');

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(criarReceita).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('categoria');
  });

  it('seção 9: avisa quando a nutrição promete resultado, antes de mandar', async () => {
    const wrapper = await montarPreenchida();
    await wrapper.find('textarea[name=nutricao]').setValue('Melhora a digestão em poucos dias.');

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    // A API também recusa; o aviso aqui é para a pessoa não perder o que
    // escreveu descobrindo o problema num erro genérico.
    expect(criarReceita).not.toHaveBeenCalled();
    expect(wrapper.text()).toMatch(/melhora/i);
  });

  it('COZ-01: os alérgenos marcados vão no corpo do pedido', async () => {
    const wrapper = await montarPreenchida();
    await wrapper.find('input[type=checkbox][value=gluten]').setValue(true);
    await wrapper.find('input[type=checkbox][value=mel]').setValue(true);

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(criarReceita).toHaveBeenCalledTimes(1);
    expect(criarReceita.mock.calls[0]?.[0]).toMatchObject({
      titulo: 'Chá de erva-doce',
      categoriaId: 'CAT-1',
      alergenos: ['gluten', 'mel'],
    });
  });

  it('não manda ingrediente nem passo em branco', async () => {
    const wrapper = await montarPreenchida();
    await wrapper.find('button[name=mais-ingrediente]').trigger('click');

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(criarReceita.mock.calls[0]?.[0]).toMatchObject({
      ingredientes: ['1 colher de erva-doce'],
    });
  });
});
