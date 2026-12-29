import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

/**
 * As fichas de trilha e de curso no celular (F6.5.9).
 *
 * As duas têm uma lista ordenada dentro — as aulas —, e no painel a ordem se
 * mudava arrastando. Arrastar com o dedo numa lista que também rola é a
 * interação que mais erra no celular: o toque que queria mover a aula rola a
 * tela, e o que queria rolar move a aula. Aqui a ordem muda por botão.
 *
 * **ADM-05** é o requisito que depende disso: a ordem da trilha é o que faz o
 * motor oferecer a aula 3 a quem terminou a 2.
 */

const {
  replace,
  push,
  buscarTrilha,
  criarTrilha,
  atualizarTrilha,
  definirOrdem,
  listarPreRequisitos,
  removerTrilha,
  buscarCurso,
  criarCurso,
  atualizarCurso,
  enviarCursoParaRevisao,
} = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  buscarTrilha: vi.fn(),
  criarTrilha: vi.fn(),
  atualizarTrilha: vi.fn(),
  definirOrdem: vi.fn(),
  listarPreRequisitos: vi.fn(),
  removerTrilha: vi.fn(),
  buscarCurso: vi.fn(),
  criarCurso: vi.fn(),
  atualizarCurso: vi.fn(),
  enviarCursoParaRevisao: vi.fn(),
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
vi.mock('../servicos/trilhas', async (original) => ({
  ...(await original<typeof import('../servicos/trilhas')>()),
  buscarTrilha,
  criarTrilha,
  atualizarTrilha,
  definirOrdem,
  listarPreRequisitos,
  removerTrilha,
}));
vi.mock('../servicos/cursos', async (original) => ({
  ...(await original<typeof import('../servicos/cursos')>()),
  buscarCurso,
  criarCurso,
  atualizarCurso,
  enviarCursoParaRevisao,
}));

import FichaDaTrilhaPage from './FichaDaTrilhaPage.vue';
import FichaDoCursoPage from './FichaDoCursoPage.vue';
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

function aula(id: string, titulo: string) {
  return { id, titulo, modalidade: 'hatha', duracaoMin: 30, status: 'APROVADO' as const };
}

function trilhaCom(aulas: ReturnType<typeof aula>[]) {
  return {
    id: 't1',
    nome: 'Mobilidade da coluna',
    descricao: 'Oito aulas em ordem',
    totalAulas: 8,
    aulasCadastradas: aulas.length,
    autor: { nome: 'Ana' },
    preRequisito: null,
    preRequisitoId: null,
    atualizadoEm: '2026-12-27T10:00:00.000Z',
    problemas: [],
    aulas,
    disponiveis: [aula('livre-1', 'Respiração deitada')],
  };
}

async function montarTrilha(id?: string) {
  rota.params = id ? { id } : {};
  rota.path = id ? `/gestao/trilhas/${id}` : '/gestao/trilhas/nova';
  const tela = mount(FichaDaTrilhaPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

async function montarCurso(id?: string) {
  rota.params = id ? { id } : {};
  rota.path = id ? `/gestao/cursos/${id}` : '/gestao/cursos/novo';
  const tela = mount(FichaDoCursoPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

function titulos(tela: ReturnType<typeof mount>, seletor: string) {
  return tela.findAll(seletor).map((elemento) => elemento.text());
}

beforeEach(() => {
  vi.clearAllMocks();
  rota.params = {};
  rota.path = '';
  listarPreRequisitos.mockResolvedValue([]);
  buscarTrilha.mockResolvedValue(trilhaCom([]));
  criarTrilha.mockResolvedValue({ id: 't-nova' });
  atualizarTrilha.mockResolvedValue({ id: 't1' });
  definirOrdem.mockImplementation((_id: string, ids: string[]) =>
    Promise.resolve(
      trilhaCom(ids.map((identificador, indice) => aula(identificador, `A${indice}`))),
    ),
  );
  criarCurso.mockResolvedValue({ id: 'c-novo' });
  atualizarCurso.mockResolvedValue({ id: 'c1' });
  enviarCursoParaRevisao.mockResolvedValue(undefined);
});

describe('a ficha da trilha', () => {
  // ADM-05: a ordem é da trilha. No celular não há arrastar com o mouse.
  it('reordena as aulas por botão, não só por arrastar', async () => {
    buscarTrilha.mockResolvedValue(trilhaCom([aula('a1', 'A'), aula('a2', 'B'), aula('a3', 'C')]));

    const tela = await montarTrilha('t1');
    await tela.findAll('[data-descer]')[0]!.trigger('click');

    expect(titulos(tela, '[data-aula] [data-titulo-da-aula]')).toEqual(['B', 'A', 'C']);
  });

  it('subir leva a aula para cima, e a primeira não sobe', async () => {
    buscarTrilha.mockResolvedValue(trilhaCom([aula('a1', 'A'), aula('a2', 'B'), aula('a3', 'C')]));

    const tela = await montarTrilha('t1');
    await tela.findAll('[data-subir]')[2]!.trigger('click');

    expect(titulos(tela, '[data-aula] [data-titulo-da-aula]')).toEqual(['A', 'C', 'B']);
    expect(tela.findAll('[data-subir]')[0]!.attributes('disabled')).toBeDefined();
  });

  it('a ordem só vai para a API quando a pessoa manda salvar', async () => {
    buscarTrilha.mockResolvedValue(trilhaCom([aula('a1', 'A'), aula('a2', 'B'), aula('a3', 'C')]));

    const tela = await montarTrilha('t1');
    await tela.findAll('[data-descer]')[0]!.trigger('click');
    expect(definirOrdem).not.toHaveBeenCalled();

    await tela.get('[data-salvar-ordem]').trigger('click');
    await flushPromises();

    expect(definirOrdem).toHaveBeenCalledWith('t1', ['a2', 'a1', 'a3']);
  });

  it('o pré-requisito não pode ser a própria trilha', async () => {
    buscarTrilha.mockResolvedValue(trilhaCom([]));
    // A API já filtra, mas o que chega à tela não é a última palavra: uma
    // trilha que depende de si mesma nunca abriria para ninguém.
    listarPreRequisitos.mockResolvedValue([
      { id: 't1', nome: 'Mobilidade da coluna' },
      { id: 't2', nome: 'Respiração' },
    ]);

    const tela = await montarTrilha('t1');

    expect(
      tela.findAll('[data-pre-requisito] option').map((opcao) => opcao.attributes('value')),
    ).not.toContain('t1');
  });

  it('a trilha nova é criada como rascunho e a tela vai para a ficha dela', async () => {
    const tela = await montarTrilha();
    await tela.get('[data-campo="nome"] input').setValue('Mobilidade da coluna');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarTrilha).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Mobilidade da coluna' }),
    );
    expect(replace).toHaveBeenCalledWith('/gestao/trilhas/t-nova');
  });

  it('a trilha sem nome não vai para a API', async () => {
    const tela = await montarTrilha();
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarTrilha).not.toHaveBeenCalled();
    expect(tela.get('[data-campo="nome"]').text()).toContain('nome');
  });

  // Review Focus: a trilha de outro professor volta 403.
  it('diz em português quando a trilha é de outro professor', async () => {
    buscarTrilha.mockRejectedValue(new ErroDaApi(403, 'Forbidden'));

    const tela = await montarTrilha('de-outro');

    expect(tela.get('[data-sem-acesso]').text()).toContain('não é sua');
  });
});

describe('a ficha do curso', () => {
  it('reordena as aulas por botão', async () => {
    const tela = await montarCurso();
    for (const titulo of ['Primeira', 'Segunda']) {
      await tela.get('[data-nova-aula]').trigger('click');
      const campos = tela.findAll('[data-aula] [data-campo="aula-titulo"] input');
      await campos[campos.length - 1]!.setValue(titulo);
    }

    await tela.findAll('[data-descer]')[0]!.trigger('click');

    const valores = tela
      .findAll('[data-aula] [data-campo="aula-titulo"] input')
      .map((campo) => (campo.element as HTMLInputElement).value);
    expect(valores).toEqual(['Segunda', 'Primeira']);
  });

  // Seção 9 do plano: a linguagem não promete resultado.
  it('recusa um título que promete resultado', async () => {
    const tela = await montarCurso();
    await tela.get('[data-campo="titulo"] input').setValue('Yoga que cura a ansiedade');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarCurso).not.toHaveBeenCalled();
    expect(tela.get('[data-erro]').text()).toContain('cura');
  });

  it('o curso sem aula não é oferecido à revisão', async () => {
    buscarCurso.mockResolvedValue({
      titulo: 'Fisiologia do movimento',
      tema: 'fisiologia',
      nivel: 2,
      status: 'RASCUNHO',
      aulas: [],
    });

    const tela = await montarCurso('c1');

    expect(tela.find('[data-enviar]').exists()).toBe(false);
  });

  it('com aula, o curso em rascunho pode ir à revisão', async () => {
    buscarCurso.mockResolvedValue({
      titulo: 'Fisiologia do movimento',
      tema: 'fisiologia',
      nivel: 2,
      status: 'RASCUNHO',
      aulas: [{ id: 'au1', titulo: 'O diafragma', tipo: 'video', duracaoMin: 12 }],
    });

    const tela = await montarCurso('c1');
    await tela.get('[data-enviar]').trigger('click');
    await flushPromises();

    expect(enviarCursoParaRevisao).toHaveBeenCalledWith('c1');
  });

  /*
   * As outras três fichas com fluxo de aprovação salvam antes de enviar. Sem
   * isso, a professora que corrige o que o master pediu e toca direto em
   * "Enviar para revisão" manda de volta exatamente o texto devolvido — a
   * correção fica no celular dela, e os dois botões ficam lado a lado.
   */
  it('enviar à revisão salva a ficha antes', async () => {
    buscarCurso.mockResolvedValue({
      titulo: 'Fisiologia do movimento',
      tema: 'fisiologia',
      nivel: 2,
      status: 'DEVOLVIDO',
      comentarioRevisao: 'Reescreva o título da aula 1.',
      aulas: [{ id: 'au1', titulo: 'O diafragma', tipo: 'video', duracaoMin: 12 }],
    });

    const tela = await montarCurso('c1');
    await tela.get('[data-aula] [data-campo="aula-titulo"] input').setValue('Como o diafragma age');
    await tela.get('[data-enviar]').trigger('click');
    await flushPromises();

    expect(atualizarCurso).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        aulas: [expect.objectContaining({ titulo: 'Como o diafragma age' })],
      }),
    );
    expect(enviarCursoParaRevisao).toHaveBeenCalledWith('c1');
  });

  it('o curso com texto que promete resultado não vai à revisão', async () => {
    buscarCurso.mockResolvedValue({
      titulo: 'Fisiologia do movimento',
      tema: 'fisiologia',
      nivel: 2,
      status: 'RASCUNHO',
      aulas: [{ id: 'au1', titulo: 'O diafragma', tipo: 'video', duracaoMin: 12 }],
    });

    const tela = await montarCurso('c1');
    await tela.get('[data-campo="titulo"] input').setValue('Yoga que cura a ansiedade');
    await tela.get('[data-enviar]').trigger('click');
    await flushPromises();

    expect(enviarCursoParaRevisao).not.toHaveBeenCalled();
    expect(tela.get('[data-erro]').text()).toContain('cura');
  });

  it('a aula de vídeo leva para a API o endereço que a pessoa digitou', async () => {
    const tela = await montarCurso();
    await tela.get('[data-campo="titulo"] input').setValue('Fisiologia do movimento');
    await tela.get('[data-nova-aula]').trigger('click');
    await tela.get('[data-aula] [data-campo="aula-titulo"] input').setValue('O diafragma');
    await tela
      .get('[data-aula] [data-campo="aula-video"] input')
      .setValue('https://youtu.be/abc123');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    const [ficha] = criarCurso.mock.calls.at(0) ?? [];
    expect((ficha as { aulas: Record<string, unknown>[] }).aulas[0]).toMatchObject({
      tipo: 'video',
      videoProvedor: 'youtube',
      videoId: 'https://youtu.be/abc123',
    });
  });

  it('a aula de leitura não manda vídeo para a API', async () => {
    const tela = await montarCurso();
    await tela.get('[data-campo="titulo"] input').setValue('Fisiologia do movimento');
    await tela.get('[data-nova-aula]').trigger('click');
    await tela.get('[data-aula] [data-campo="aula-titulo"] input').setValue('O diafragma');
    await tela.get('[data-aula] [data-campo="aula-tipo"] select').setValue('texto');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    const [ficha] = criarCurso.mock.calls.at(0) ?? [];
    expect((ficha as { aulas: Record<string, unknown>[] }).aulas[0]).toMatchObject({
      tipo: 'texto',
      videoId: undefined,
      videoProvedor: undefined,
    });
  });
});
