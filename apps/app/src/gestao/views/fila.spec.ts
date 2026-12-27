import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

/**
 * A fila de revisão no celular (F6.5.7).
 *
 * Três coisas que o painel antigo não fazia e que esta tela precisa fazer:
 *
 * 1. **ADM-06** — lá, aprovar e devolver apareciam para qualquer um que
 *    abrisse a tela, e só a API recusava. Quem é professor via dois botões
 *    que nunca funcionariam.
 * 2. O comentário da devolução vinha de um `window.prompt`, que no celular
 *    não dá para colar nem revisar. Aqui é campo na tela, e exigido.
 * 3. Aprovar recarregava a fila inteira do servidor. Numa conexão ruim isso
 *    é um tempo em branco por item revisado; aqui o item sai na hora.
 */

const { push, listarFila, aprovarDaFila, devolverDaFila } = vi.hoisted(() => ({
  push: vi.fn(),
  listarFila: vi.fn(),
  aprovarDaFila: vi.fn(),
  devolverDaFila: vi.fn(),
}));

vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/servicos/api', () => ({ chamar: vi.fn() }));
vi.mock('../servicos/fila', async (original) => ({
  ...(await original<typeof import('../servicos/fila')>()),
  listarFila,
  aprovarDaFila,
  devolverDaFila,
}));

import FilaDeRevisaoPage from './FilaDeRevisaoPage.vue';
import type { ItemDaFila } from '../servicos/fila';
import { sessao } from '@/servicos/sessao';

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
  IonInput: {
    props: ['modelValue'],
    template: '<input :value="modelValue" @input="$emit(\'ionInput\', $event)" />',
  },
  IonTextarea: defineComponent({
    props: { modelValue: { type: String, default: '' } },
    emits: ['ionInput'],
    methods: {
      aoDigitar(evento: Event) {
        this.$emit('ionInput', evento);
      },
    },
    template: '<textarea :value="modelValue" @input="aoDigitar" />',
  }),
};

function naFila(id: string, titulo: string): ItemDaFila {
  return {
    id,
    tipo: 'pratica',
    titulo,
    detalhe: 'hatha · 20 min',
    atualizadoEm: '2026-12-20T10:00:00.000Z',
    autor: { nome: 'Ana' },
  };
}

async function montar(opcoes: { papel: string; itens?: number } = { papel: 'MASTER' }) {
  sessao.value = {
    accessToken: 'a',
    refreshToken: 'r',
    expiraEm: 0,
    usuario: { id: '1', nome: 'Marcos', email: 'marcos@life.local', papel: opcoes.papel },
  };
  listarFila.mockResolvedValue(
    Array.from({ length: opcoes.itens ?? 1 }, (_, i) => naFila(`p${i}`, `Prática ${i}`)),
  );

  const tela = mount(FilaDeRevisaoPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

beforeEach(() => {
  vi.clearAllMocks();
  aprovarDaFila.mockResolvedValue(undefined);
  devolverDaFila.mockResolvedValue(undefined);
});

afterEach(() => {
  sessao.value = null;
});

describe('a fila de revisão', () => {
  // ADM-06: aprovar e devolver são do master. O professor envia e espera.
  it('só master e admin veem aprovar e devolver', async () => {
    for (const [papel, esperado] of [
      ['PROFESSOR', false],
      ['MASTER', true],
      ['ADMIN', true],
    ] as const) {
      const tela = await montar({ papel });

      expect({
        papel,
        aprovar: tela.find('[data-aprovar]').exists(),
        devolver: tela.find('[data-devolver]').exists(),
      }).toEqual({ papel, aprovar: esperado, devolver: esperado });
    }
  });

  it('o professor vê a fila dele, e não uma tela trancada', async () => {
    const tela = await montar({ papel: 'PROFESSOR' });

    expect(tela.text()).toContain('Prática 0');
  });

  it('devolver exige comentário, porque devolver sem dizer por quê não ajuda ninguém', async () => {
    const tela = await montar({ papel: 'MASTER' });

    await tela.get('[data-devolver]').trigger('click');
    await tela.get('[data-confirmar-devolucao]').trigger('click');

    expect(devolverDaFila).not.toHaveBeenCalled();
    expect(tela.get('.gestao-erro').text()).toContain('Escreva o que precisa mudar');
  });

  it('com comentário, devolver manda o texto e tira o item da fila', async () => {
    const tela = await montar({ papel: 'MASTER', itens: 2 });

    await tela.get('[data-devolver]').trigger('click');
    await tela.get('textarea').setValue('Falta a contraindicação de joelho.');
    await tela.get('[data-confirmar-devolucao]').trigger('click');
    await flushPromises();

    expect(devolverDaFila).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'p0' }),
      'Falta a contraindicação de joelho.',
    );
    expect(tela.findAll('[data-linha]')).toHaveLength(1);
  });

  it('aprovado sai da fila sem recarregar a página', async () => {
    const tela = await montar({ papel: 'MASTER', itens: 2 });

    await tela.get('[data-aprovar]').trigger('click');
    await flushPromises();

    expect(aprovarDaFila).toHaveBeenCalledOnce();
    expect(listarFila).toHaveBeenCalledOnce();
    expect(tela.findAll('[data-linha]')).toHaveLength(1);
  });

  it('se a API recusa, o item continua na fila e a pessoa lê o porquê', async () => {
    aprovarDaFila.mockRejectedValue(new Error('Você não tem permissão'));
    const tela = await montar({ papel: 'MASTER', itens: 2 });

    await tela.get('[data-aprovar]').trigger('click');
    await flushPromises();

    expect(tela.findAll('[data-linha]')).toHaveLength(2);
    expect(tela.get('.gestao-erro').text()).toContain('Você não tem permissão');
  });

  it('fila vazia é notícia boa, e diz isso', async () => {
    const tela = await montar({ papel: 'MASTER', itens: 0 });

    expect(tela.get('[data-vazio]').text()).toContain('Nada esperando revisão');
  });
});
