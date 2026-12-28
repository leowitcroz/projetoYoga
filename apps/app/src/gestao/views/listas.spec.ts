import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, type Component } from 'vue';

/**
 * As sete listas da gestão (F6.5.6).
 *
 * O que estes testes afirmam não é marcação, e sim três coisas que a
 * migração do painel pode quebrar sem ninguém ver: que a tela mostra o que a
 * API devolveu, que uma lista vazia **explica** em vez de ficar em branco, e
 * que a lista de alunos não traz dado de saúde (ADM-10).
 *
 * Os serviços são trocados por `vi.fn()` um a um, com `importOriginal`: as
 * tabelas de nomes (`NOME_DO_STATUS`, `DOSHAS`) continuam valendo as de
 * verdade, então um nome de situação que mudasse no serviço apareceria aqui.
 */

// `vi.hoisted` porque os `vi.mock` sobem para o topo do arquivo: sem isto, a
// fabrica do mock roda antes destas constantes existirem.
const {
  push,
  listarConteudos,
  listarTrilhas,
  listarCursos,
  listarReceitas,
  listarOrientacoes,
  listarAlunos,
  listarTermos,
} = vi.hoisted(() => ({
  push: vi.fn(),
  listarConteudos: vi.fn(),
  listarTrilhas: vi.fn(),
  listarCursos: vi.fn(),
  listarReceitas: vi.fn(),
  listarOrientacoes: vi.fn(),
  listarAlunos: vi.fn(),
  listarTermos: vi.fn(),
}));

vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));

// Nada de rede nem de cofre do aparelho: as telas só enxergam os serviços.
vi.mock('@/servicos/api', () => ({ chamar: vi.fn() }));

vi.mock('../servicos/conteudos', async (original) => ({
  ...(await original<typeof import('../servicos/conteudos')>()),
  listarConteudos,
}));
vi.mock('../servicos/trilhas', async (original) => ({
  ...(await original<typeof import('../servicos/trilhas')>()),
  listarTrilhas,
}));
vi.mock('../servicos/cursos', async (original) => ({
  ...(await original<typeof import('../servicos/cursos')>()),
  listarCursos,
}));
vi.mock('../servicos/receitas', async (original) => ({
  ...(await original<typeof import('../servicos/receitas')>()),
  listarReceitas,
}));
vi.mock('../servicos/orientacoes', async (original) => ({
  ...(await original<typeof import('../servicos/orientacoes')>()),
  listarOrientacoes,
}));
vi.mock('../servicos/alunos', async (original) => ({
  ...(await original<typeof import('../servicos/alunos')>()),
  listarAlunos,
}));
vi.mock('../servicos/cozinha', async (original) => ({
  ...(await original<typeof import('../servicos/cozinha')>()),
  listarTermos,
}));

import CozinhaDaGestaoPage from './CozinhaDaGestaoPage.vue';
import ListaDeAlunosPage from './ListaDeAlunosPage.vue';
import ListaDeCursosPage from './ListaDeCursosPage.vue';
import ListaDeOrientacoesPage from './ListaDeOrientacoesPage.vue';
import ListaDePraticasPage from './ListaDePraticasPage.vue';
import ListaDeReceitasPage from './ListaDeReceitasPage.vue';
import ListaDeTrilhasPage from './ListaDeTrilhasPage.vue';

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
  IonSpinner: { template: '<i />' },
  IonLabel: { template: '<span><slot /></span>' },
  IonSegment: defineComponent({
    props: { modelValue: { type: String, default: '' } },
    emits: ['update:modelValue'],
    methods: {
      aoClicar(evento: MouseEvent) {
        const aba = (evento.target as HTMLElement).getAttribute('data-aba');
        if (aba) this.$emit('update:modelValue', aba);
      },
    },
    template: '<div @click="aoClicar"><slot /></div>',
  }),
  IonSegmentButton: { props: ['value'], template: '<button :data-aba="value"><slot /></button>' },
};

async function montar(tela: Component) {
  const montada = mount(tela, { global: { stubs: ionicos } });
  await flushPromises();
  return montada;
}

beforeEach(() => {
  vi.clearAllMocks();
  listarConteudos.mockResolvedValue([]);
  listarTrilhas.mockResolvedValue([]);
  listarCursos.mockResolvedValue([]);
  listarReceitas.mockResolvedValue([]);
  listarOrientacoes.mockResolvedValue([]);
  listarAlunos.mockResolvedValue([]);
  listarTermos.mockResolvedValue([]);
});

describe('as listas da gestão', () => {
  it('mostra as práticas que a API devolveu', async () => {
    listarConteudos.mockResolvedValue([
      { id: '1', titulo: 'Hatha da manhã', duracaoMin: 20, status: 'APROVADO' },
    ]);

    const tela = await montar(ListaDePraticasPage);

    expect(tela.get('[data-principal]').text()).toBe('Hatha da manhã');
    expect(tela.text()).toContain('Aprovado');
  });

  it('lista vazia explica, em vez de mostrar nada', async () => {
    const tela = await montar(ListaDePraticasPage);

    expect(tela.get('[data-vazio]').text()).toContain('Nenhuma prática');
  });

  it('a trilha mostra quanto já foi montado dela', async () => {
    listarTrilhas.mockResolvedValue([
      { id: 't1', nome: 'Fundamentos', aulasCadastradas: 3, totalAulas: 8, preRequisito: null },
    ]);

    const tela = await montar(ListaDeTrilhasPage);

    expect(tela.text()).toContain('3 de 8');
  });

  it('a API fora do ar vira recado, não tela em branco', async () => {
    listarCursos.mockRejectedValue(new Error('Sem conexão'));

    const tela = await montar(ListaDeCursosPage);

    expect(tela.get('.gestao-erro').text()).toContain('Sem conexão');
  });

  it('tocar numa receita abre a ficha dela', async () => {
    listarReceitas.mockResolvedValue([
      { id: 'r9', titulo: 'Kitchari', tempoMin: 30, status: 'APROVADO' },
    ]);

    const tela = await montar(ListaDeReceitasPage);
    await tela.get('[data-linha]').trigger('click');

    expect(push).toHaveBeenCalledWith('/gestao/receitas/r9');
  });

  it('a orientação mostra o dosha pelo nome, não pelo código', async () => {
    listarOrientacoes.mockResolvedValue([
      { id: 'o1', titulo: 'Rotina da manhã', dosha: 'vata', status: 'APROVADO', ativo: true },
    ]);

    const tela = await montar(ListaDeOrientacoesPage);

    expect(tela.text()).toContain('Vata');
  });

  // ADM-10: nenhuma tela de gestão mostra dado de saúde individual.
  it('a lista de alunos não mostra dosha, condição nem estado', async () => {
    listarAlunos.mockResolvedValue([
      {
        id: '1',
        nome: 'Ana',
        email: 'ana@exemplo.com',
        criadoEm: '2026-03-01T10:00:00.000Z',
        emailConfirmado: true,
        praticas: 4,
      },
    ]);

    const tela = await montar(ListaDeAlunosPage);

    expect(tela.text()).toContain('Ana');
    for (const proibido of ['vata', 'pitta', 'kapha', 'ansiedade', 'condic']) {
      expect(tela.text().toLowerCase()).not.toContain(proibido);
    }
  });

  /*
   * O autor some da lista e a lista passa a mentir por omissão: para o master,
   * que vê o conteúdo de todos os professores, duas práticas com o mesmo
   * título viram duas linhas idênticas. Na fila de revisão o autor aparece;
   * nas listas, sumiu na migração — e o plano dizia para manter as colunas
   * que a tela do painel mostrava.
   */
  it('as listas dizem de quem é cada conteúdo', async () => {
    const autor = { nome: 'Ana Professora' };
    listarConteudos.mockResolvedValue([
      { id: '1', titulo: 'Hatha da manhã', duracaoMin: 20, status: 'APROVADO', autor },
    ]);
    listarTrilhas.mockResolvedValue([
      { id: 't1', nome: 'Coluna', totalAulas: 8, aulasCadastradas: 8, problemas: [], autor },
    ]);
    listarCursos.mockResolvedValue([
      {
        id: 'c1',
        titulo: 'Fisiologia',
        tema: 'fisiologia',
        nivel: 2,
        aulas: 3,
        status: 'APROVADO',
        autor,
      },
    ]);
    listarReceitas.mockResolvedValue([
      {
        id: 'r1',
        titulo: 'Kitchari',
        tempoMin: 40,
        dificuldade: 'facil',
        status: 'APROVADO',
        autor,
      },
    ]);
    listarOrientacoes.mockResolvedValue([
      {
        id: 'o1',
        titulo: 'Vata no outono',
        dosha: 'vata',
        resumo: 'O vento seca',
        ativo: true,
        status: 'APROVADO',
        autor,
      },
    ]);

    for (const pagina of [
      ListaDePraticasPage,
      ListaDeTrilhasPage,
      ListaDeCursosPage,
      ListaDeReceitasPage,
      ListaDeOrientacoesPage,
    ]) {
      const tela = await montar(pagina);
      expect({ tela: pagina.__name, texto: tela.text().includes('Ana Professora') }).toEqual({
        tela: pagina.__name,
        texto: true,
      });
    }
  });

  it('a Cozinha troca entre categorias e objetivos', async () => {
    listarTermos.mockImplementation((tipo: string) =>
      Promise.resolve(
        tipo === 'categorias'
          ? [{ id: 'c1', nome: 'Café da manhã', slug: 'cafe', ordem: 1, _count: { receitas: 2 } }]
          : [
              {
                id: 'o1',
                nome: 'Dormir melhor',
                slug: 'dormir',
                ordem: 1,
                _count: { receitas: 5 },
              },
            ],
      ),
    );

    const tela = await montar(CozinhaDaGestaoPage);
    expect(tela.get('[data-principal]').text()).toBe('Café da manhã');

    await tela.get('[data-aba="objetivos"]').trigger('click');
    await flushPromises();

    expect(tela.get('[data-principal]').text()).toBe('Dormir melhor');
  });
});
