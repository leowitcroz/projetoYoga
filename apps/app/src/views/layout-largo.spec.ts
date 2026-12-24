import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import TabsPage from './TabsPage.vue';

/**
 * A versão para computador (F5.7).
 *
 * O LIFE nasceu de celular, e numa janela larga a barra de seis abas ficava
 * presa no rodapé de uma coluna estreita, com metade da tela vazia dos dois
 * lados. A partir de 1024px a navegação vira uma coluna lateral — a largura
 * em que cabem a coluna de leitura e o menu sem apertar nenhum dos dois.
 *
 * Testar CSS é frágil; o que se prova aqui é a estrutura que o layout largo
 * exige, e que ela acompanha a janela.
 */
describe('Layout para tela larga', () => {
  function montar(largura: number) {
    window.innerWidth = largura;

    return mount(TabsPage, {
      global: {
        stubs: {
          IonPage: { template: '<div><slot /></div>' },
          IonTabs: { template: '<div><slot /></div>' },
          IonRouterOutlet: { template: '<div />' },
          IonTabBar: { template: '<nav><slot /></nav>' },
          IonTabButton: { template: '<a><slot /></a>' },
          IonIcon: { template: '<i />' },
          IonLabel: { template: '<span><slot /></span>' },
        },
      },
    });
  }

  it('F5.7: a navegação vira coluna lateral em tela larga', () => {
    const tela = montar(1280);

    expect(tela.find('[data-layout="lateral"]').exists()).toBe(true);
  });

  it('F5.7: no celular a barra de abas continua embaixo', () => {
    const tela = montar(390);

    expect(tela.find('[data-layout="lateral"]').exists()).toBe(false);
  });

  it('F5.7: esticar a janela já troca o layout, sem recarregar', async () => {
    const tela = montar(390);

    window.innerWidth = 1280;
    window.dispatchEvent(new Event('resize'));
    await flushPromises();

    expect(tela.find('[data-layout="lateral"]').exists()).toBe(true);
  });
});
