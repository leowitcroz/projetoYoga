import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

/**
 * As fichas de receita e de orientação no celular (F6.5.10).
 *
 * Duas regras de conteúdo mandam na forma destas telas:
 *
 * - **COZ-01**: o alérgeno não declarado é o que faz a receita com trigo
 *   chegar a quem marcou glúten. No painel a lista vazia passava, e lista
 *   vazia é ambígua: pode ser "não tem nenhum" ou "ninguém conferiu". Aqui a
 *   pessoa responde, e "nenhum destes" é uma resposta que ela dá.
 * - **COZ-02 e seção 9**: o que a nutrição mede e o que a tradição associa
 *   ficam em campos separados. Num campo só, a leitura tradicional chegaria
 *   ao aluno com cara de ciência.
 */

const {
  replace,
  push,
  buscarReceita,
  criarReceita,
  atualizarReceita,
  enviarReceitaParaRevisao,
  buscarOrientacao,
  criarOrientacao,
  atualizarOrientacao,
  enviarOrientacaoParaRevisao,
  listarTermos,
} = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  buscarReceita: vi.fn(),
  criarReceita: vi.fn(),
  atualizarReceita: vi.fn(),
  enviarReceitaParaRevisao: vi.fn(),
  buscarOrientacao: vi.fn(),
  criarOrientacao: vi.fn(),
  atualizarOrientacao: vi.fn(),
  enviarOrientacaoParaRevisao: vi.fn(),
  listarTermos: vi.fn(),
}));

const rota = { params: {} as Record<string, string>, path: '' };

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace, push }),
  useRoute: () => rota,
}));
vi.mock('@/servicos/api', async (original) => ({
  ...(await original<typeof import('@/servicos/api')>()),
  chamar: vi.fn(),
}));
vi.mock('../servicos/receitas', async (original) => ({
  ...(await original<typeof import('../servicos/receitas')>()),
  buscarReceita,
  criarReceita,
  atualizarReceita,
  enviarReceitaParaRevisao,
}));
vi.mock('../servicos/orientacoes', async (original) => ({
  ...(await original<typeof import('../servicos/orientacoes')>()),
  buscarOrientacao,
  criarOrientacao,
  atualizarOrientacao,
  enviarOrientacaoParaRevisao,
}));
vi.mock('../servicos/cozinha', async (original) => ({
  ...(await original<typeof import('../servicos/cozinha')>()),
  listarTermos,
}));

import FichaDaOrientacaoPage from './FichaDaOrientacaoPage.vue';
import FichaDaReceitaPage from './FichaDaReceitaPage.vue';
import { ErroDaApi } from '@/servicos/api';

/** Um `ion-input` ou `ion-textarea` de mentira que emite `ionInput`. */
function campoStub(tag: 'input' | 'textarea') {
  return defineComponent({
    props: { modelValue: { type: [String, Number], default: '' } },
    emits: ['ionInput'],
    methods: {
      aoDigitar(evento: Event) {
        this.$emit('ionInput', evento);
      },
    },
    template: `<${tag} :value="modelValue" @input="aoDigitar" />`,
  });
}

const ionicos = {
  IonPage: { template: '<div><slot /></div>' },
  IonHeader: { template: '<div><slot /></div>' },
  IonToolbar: { template: '<div><slot /></div>' },
  IonTitle: { template: '<h1><slot /></h1>' },
  IonContent: { template: '<div><slot /></div>' },
  IonButtons: { template: '<div><slot /></div>' },
  IonBackButton: { template: '<button />' },
  IonButton: { template: '<button><slot /></button>' },
  IonIcon: { template: '<i />' },
  IonInput: campoStub('input'),
  IonTextarea: campoStub('textarea'),
};

const CATEGORIAS = [
  {
    id: 'cat-1',
    nome: 'Café da manhã',
    slug: 'cafe',
    icone: null,
    ordem: 1,
    ativo: true,
    _count: { receitas: 2 },
  },
];
const OBJETIVOS = [
  {
    id: 'obj-1',
    nome: 'Leveza',
    slug: 'leveza',
    icone: null,
    ordem: 1,
    ativo: true,
    _count: { receitas: 1 },
  },
];

function receitaGravada(extras: Record<string, unknown> = {}) {
  return {
    titulo: 'Kitchari de mung',
    subtitulo: 'O prato que o Ayurveda chama de comida de recuperação',
    tempoMin: 40,
    dificuldade: 'facil',
    categoriaId: 'cat-1',
    ingredientes: ['1 xícara de mung', '1 xícara de arroz'],
    preparo: ['Lave o mung', 'Cozinhe por 40 minutos'],
    alergenos: [],
    objetivoIds: [],
    status: 'RASCUNHO',
    ...extras,
  };
}

async function montarReceita(id?: string) {
  rota.params = id ? { id } : {};
  rota.path = id ? `/gestao/receitas/${id}` : '/gestao/receitas/nova';
  const tela = mount(FichaDaReceitaPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

async function montarOrientacao(id?: string) {
  rota.params = id ? { id } : {};
  rota.path = id ? `/gestao/orientacoes/${id}` : '/gestao/orientacoes/nova';
  const tela = mount(FichaDaOrientacaoPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

beforeEach(() => {
  vi.clearAllMocks();
  rota.params = {};
  rota.path = '';
  listarTermos.mockImplementation((tipo: string) =>
    Promise.resolve(tipo === 'categorias' ? CATEGORIAS : OBJETIVOS),
  );
  buscarReceita.mockResolvedValue(receitaGravada());
  criarReceita.mockResolvedValue({ id: 'r-nova' });
  atualizarReceita.mockResolvedValue({ id: 'r1' });
  enviarReceitaParaRevisao.mockResolvedValue(undefined);
  criarOrientacao.mockResolvedValue({ id: 'o-nova' });
  atualizarOrientacao.mockResolvedValue({ id: 'o1' });
  enviarOrientacaoParaRevisao.mockResolvedValue(undefined);
});

describe('a ficha da receita', () => {
  // COZ-02 e seção 9: misturar os dois blocos apresentaria leitura
  // tradicional como ciência.
  it('tem Nutrição e Visão Ayurvédica em campos separados', async () => {
    const tela = await montarReceita();

    expect(tela.find('[data-campo="nutricao"]').exists()).toBe(true);
    expect(tela.find('[data-campo="ayurveda"]').exists()).toBe(true);
  });

  // COZ-01: alérgeno não declarado é o que faz a receita chegar a quem não pode.
  it('exige responder a lista de alérgenos antes de mandar à revisão', async () => {
    const tela = await montarReceita('r1');

    await tela.get('[data-enviar-revisao]').trigger('click');
    await flushPromises();

    expect(enviarReceitaParaRevisao).not.toHaveBeenCalled();
    expect(tela.get('[data-erro-alergenos]').text()).toContain('alérgeno');
  });

  it('"nenhum destes" é uma resposta, e libera o envio', async () => {
    const tela = await montarReceita('r1');

    await tela.get('[data-sem-alergenos] input').setValue(true);
    await tela.get('[data-enviar-revisao]').trigger('click');
    await flushPromises();

    expect(enviarReceitaParaRevisao).toHaveBeenCalledWith('r1');
  });

  it('marcar um alérgeno também responde a lista', async () => {
    const tela = await montarReceita('r1');

    await tela.get('[data-alergeno="gluten"] input').setValue(true);
    await tela.get('[data-enviar-revisao]').trigger('click');
    await flushPromises();

    expect(enviarReceitaParaRevisao).toHaveBeenCalledWith('r1');
    expect(atualizarReceita).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({ alergenos: ['gluten'] }),
    );
  });

  it('a receita que já declarou alérgeno abre respondida', async () => {
    buscarReceita.mockResolvedValue(receitaGravada({ alergenos: ['lactose'] }));

    const tela = await montarReceita('r1');
    await tela.get('[data-enviar-revisao]').trigger('click');
    await flushPromises();

    expect(enviarReceitaParaRevisao).toHaveBeenCalledWith('r1');
  });

  it('marcar "nenhum destes" desmarca os alérgenos já escolhidos', async () => {
    buscarReceita.mockResolvedValue(receitaGravada({ alergenos: ['lactose'] }));

    const tela = await montarReceita('r1');
    await tela.get('[data-sem-alergenos] input').setValue(true);
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(atualizarReceita).toHaveBeenCalledWith('r1', expect.objectContaining({ alergenos: [] }));
  });

  // Seção 9 do plano: a linguagem não promete resultado.
  it('recusa um texto que promete resultado', async () => {
    const tela = await montarReceita();
    await tela.get('[data-campo="titulo"] input').setValue('Chá que cura a insônia');
    await tela.get('[data-campo="categoria"] select').setValue('cat-1');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarReceita).not.toHaveBeenCalled();
    expect(tela.get('[data-erro]').text()).toContain('cura');
  });

  it('a receita sem categoria não vai para a API', async () => {
    const tela = await montarReceita();
    await tela.get('[data-campo="titulo"] input').setValue('Kitchari de mung');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarReceita).not.toHaveBeenCalled();
    expect(tela.get('[data-erro]').text()).toContain('categoria');
  });
});

describe('a ficha da orientação', () => {
  // Seção 9: a leitura tradicional e o que a fisiologia descreve não se
  // misturam num parágrafo só.
  it('separa a leitura tradicional do que a fisiologia descreve', async () => {
    const tela = await montarOrientacao();

    expect(tela.find('[data-campo="tradicao"]').exists()).toBe(true);
    expect(tela.find('[data-campo="fisiologia"]').exists()).toBe(true);
  });

  it('exige pelo menos duas ações para o dia', async () => {
    const tela = await montarOrientacao();
    await tela.get('[data-campo="titulo"] input').setValue('Vata no outono');
    await tela.get('[data-campo="resumo"] textarea').setValue('O vento seca, e o corpo acompanha.');
    await tela
      .get('[data-campo="tradicao"] textarea')
      .setValue('A tradição associa o outono ao aumento de vata.');
    await tela.get('[data-acao="0"] input').setValue('Beba água morna ao acordar');

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarOrientacao).not.toHaveBeenCalled();
    expect(tela.get('[data-erro]').text()).toContain('duas ações');
  });

  it('no máximo quatro ações: mais do que isso ninguém faz num dia', async () => {
    const tela = await montarOrientacao();
    // Clica enquanto o botão existir: é o sumiço dele que é o limite.
    for (let tentativa = 0; tentativa < 5; tentativa += 1) {
      const mais = tela.find('[data-nova-acao]');
      if (!mais.exists()) break;
      await mais.trigger('click');
    }

    expect(tela.findAll('[data-acao]')).toHaveLength(4);
    expect(tela.find('[data-nova-acao]').exists()).toBe(false);
  });

  it('a orientação completa chega à API com as ações limpas', async () => {
    const tela = await montarOrientacao();
    await tela.get('[data-campo="titulo"] input').setValue('Vata no outono');
    await tela.get('[data-campo="resumo"] textarea').setValue('O vento seca, e o corpo acompanha.');
    await tela
      .get('[data-campo="tradicao"] textarea')
      .setValue('A tradição associa o outono ao aumento de vata.');
    await tela.get('[data-acao="0"] input').setValue('Beba água morna ao acordar');
    await tela.get('[data-acao="1"] input').setValue('Durma antes das 22h');

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarOrientacao).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: 'Vata no outono',
        acoes: ['Beba água morna ao acordar', 'Durma antes das 22h'],
      }),
    );
  });

  // Review Focus: a orientação de outro professor volta 403.
  it('diz em português quando a orientação é de outra pessoa', async () => {
    buscarOrientacao.mockRejectedValue(new ErroDaApi(403, 'Forbidden'));

    const tela = await montarOrientacao('de-outro');

    expect(tela.get('[data-sem-acesso]').text()).toContain('não é sua');
  });
});
