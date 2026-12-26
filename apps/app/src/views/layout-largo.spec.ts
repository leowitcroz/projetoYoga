import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import TabsPage from './TabsPage.vue';

const FONTE = readFileSync(join(process.cwd(), 'src/views/TabsPage.vue'), 'utf-8');

/**
 * Devolve o corpo do bloco CSS de um seletor dentro de TabsPage.vue.
 *
 * O jsdom nao carrega a folha de estilo do Ionic nem o shadow DOM do
 * `ion-tab-button`, entao a altura das abas nao da para medir aqui. O que da
 * para provar e a regra escrita: o Ionic manda `height: 100%` no botao, e
 * numa coluna isso faz cada aba ocupar a coluna inteira. A prova no navegador
 * e a auditoria com Playwright.
 */
function blocoDeEstilo(seletor: string): string {
  const inicio = FONTE.indexOf(seletor);
  if (inicio === -1) throw new Error(`Seletor nao encontrado: ${seletor}`);

  const abre = FONTE.indexOf('{', inicio);
  const fecha = FONTE.indexOf('}', abre);

  return FONTE.slice(abre + 1, fecha);
}

function medida(bloco: string, propriedade: string): number {
  const achado = new RegExp(`(?:^|[;\\s])${propriedade}:\\s*(\\d+)px`).exec(bloco);
  if (!achado) throw new Error(`Sem ${propriedade} no bloco`);

  return Number(achado[1]);
}

const ABA_LATERAL = "[data-layout='lateral'] ion-tab-button";
const BARRA_LATERAL = "[data-layout='lateral'] ion-tab-bar";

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

  it('F5.7: na coluna lateral a aba tem a altura do conteudo, nao a da coluna', () => {
    expect(blocoDeEstilo(ABA_LATERAL)).toMatch(/(?:^|[;\s])height:\s*auto/);
  });

  it('F5.7: as seis abas cabem numa janela de 800px, com alvo de toque confortavel', () => {
    const aba = blocoDeEstilo(ABA_LATERAL);
    const barra = blocoDeEstilo(BARRA_LATERAL);

    const altura = medida(aba, 'min-height');
    const espaco = medida(barra, 'gap');
    const folga = medida(barra, 'padding-top');

    expect(altura).toBeGreaterThanOrEqual(44);
    expect(6 * altura + 5 * espaco + 2 * folga).toBeLessThanOrEqual(800);
  });
});
