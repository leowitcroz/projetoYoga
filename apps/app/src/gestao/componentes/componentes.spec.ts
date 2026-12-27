import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

/**
 * Os componentes da gestão (F6.5.5).
 *
 * São quatro peças que todas as telas das tarefas seguintes usam. Testá-las
 * aqui é o que permite às telas testarem comportamento em vez de marcação.
 */
import CampoDeTexto from './CampoDeTexto.vue';
import ListaOuTabela from './ListaOuTabela.vue';
import MolduraDaGestao from './MolduraDaGestao.vue';
import SecaoDoFormulario from './SecaoDoFormulario.vue';

const ionicos = {
  IonPage: { template: '<div><slot /></div>' },
  IonHeader: { template: '<div><slot /></div>' },
  IonToolbar: { template: '<div><slot /></div>' },
  IonTitle: { template: '<h1><slot /></h1>' },
  IonContent: { template: '<div><slot /></div>' },
  IonButtons: { template: '<div><slot /></div>' },
  IonBackButton: { template: '<button />' },
  IonIcon: { template: '<i />' },
  IonInput: {
    props: ['modelValue'],
    template: '<input :value="modelValue" @input="$emit(\'ionInput\', $event)" />',
  },
  IonTextarea: {
    props: ['modelValue'],
    template: '<textarea :value="modelValue" @input="$emit(\'ionInput\', $event)" />',
  },
};

const COLUNAS = [
  { chave: 'titulo', rotulo: 'Título', principal: true },
  { chave: 'status', rotulo: 'Status' },
];

describe('CampoDeTexto', () => {
  it('mostra o erro e marca o campo como inválido', () => {
    const tela = mount(CampoDeTexto, {
      props: { rotulo: 'Título', modelValue: '', erro: 'Obrigatório' },
      global: { stubs: ionicos },
    });

    expect(tela.get('.gestao-erro').text()).toBe('Obrigatório');
    expect(tela.get('input').attributes('aria-invalid')).toBe('true');
  });

  it('sem erro, não anuncia campo inválido ao leitor de tela', () => {
    const tela = mount(CampoDeTexto, {
      props: { rotulo: 'Título', modelValue: '' },
      global: { stubs: ionicos },
    });

    expect(tela.find('.gestao-erro').exists()).toBe(false);
    expect(tela.get('input').attributes('aria-invalid')).toBe('false');
  });

  it('vira caixa de texto de várias linhas quando a ficha pede', () => {
    const tela = mount(CampoDeTexto, {
      props: { rotulo: 'Descrição', modelValue: '', linhas: 4 },
      global: { stubs: ionicos },
    });

    expect(tela.find('textarea').exists()).toBe(true);
    expect(tela.find('input').exists()).toBe(false);
  });

  it('o rótulo aponta para o campo, para o toque acertar', () => {
    const tela = mount(CampoDeTexto, {
      props: { rotulo: 'Título', modelValue: '' },
      global: { stubs: ionicos },
    });

    expect(tela.get('label').attributes('for')).toBe(tela.get('input').attributes('id'));
  });
});

describe('ListaOuTabela', () => {
  it('desenha um cartão por linha, com a coluna principal como título', () => {
    const tela = mount(ListaOuTabela, {
      props: { colunas: COLUNAS, linhas: [{ titulo: 'Hatha da manhã', status: 'Aprovado' }] },
      global: { stubs: ionicos },
    });

    expect(tela.findAll('[data-linha]')).toHaveLength(1);
    expect(tela.get('[data-principal]').text()).toBe('Hatha da manhã');
  });

  it('avisa qual linha foi aberta', async () => {
    const linha = { id: 'abc', titulo: 'X', status: 'Rascunho' };
    const tela = mount(ListaOuTabela, {
      props: { colunas: COLUNAS, linhas: [linha] },
      global: { stubs: ionicos },
    });

    await tela.get('[data-linha]').trigger('click');
    expect(tela.emitted('abrir')?.[0]).toEqual([linha]);
  });

  it('desenha também a tabela, que o CSS mostra a partir de 1024px', () => {
    const tela = mount(ListaOuTabela, {
      props: { colunas: COLUNAS, linhas: [{ titulo: 'Hatha', status: 'Aprovado' }] },
      global: { stubs: ionicos },
    });

    expect(tela.findAll('.gestao-tabela th').map((e) => e.text())).toEqual(['Título', 'Status']);
    expect(tela.findAll('[data-linha-tabela]')).toHaveLength(1);
  });

  it('lista vazia explica, em vez de mostrar um retângulo vazio', () => {
    const tela = mount(ListaOuTabela, {
      props: { colunas: COLUNAS, linhas: [], vazio: 'Nenhuma prática cadastrada ainda.' },
      global: { stubs: ionicos },
    });

    expect(tela.get('[data-vazio]').text()).toBe('Nenhuma prática cadastrada ainda.');
    expect(tela.find('[data-linha]').exists()).toBe(false);
  });
});

describe('MolduraDaGestao e SecaoDoFormulario', () => {
  it('a moldura mostra o título e o que vier no slot', () => {
    const tela = mount(MolduraDaGestao, {
      props: { titulo: 'Práticas' },
      slots: { default: '<p>conteúdo</p>', acoes: '<button>Nova</button>' },
      global: { stubs: ionicos },
    });

    expect(tela.text()).toContain('Práticas');
    expect(tela.text()).toContain('conteúdo');
    expect(tela.text()).toContain('Nova');
  });

  it('a seção do formulário agrupa campos sob um título', () => {
    const tela = mount(SecaoDoFormulario, {
      props: { titulo: 'Segurança' },
      slots: { default: '<p>campos</p>' },
      global: { stubs: ionicos },
    });

    expect(tela.get('h2').text()).toBe('Segurança');
    expect(tela.text()).toContain('campos');
  });
});
