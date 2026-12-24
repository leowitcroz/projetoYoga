import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeuProgresso } from '@life/shared';

/**
 * "Meu progresso" (EU-01).
 *
 * O que estes testes guardam é a seção 9 na tela que mais tenta escorregar
 * para a cobrança: progresso é onde cabe dizer "você falhou", e o plano
 * proíbe. Convite, nunca acusação — e contagem, nunca porcentagem.
 */

const push = vi.fn();
const back = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class extends Error {},
}));

import MeuProgressoPage from './MeuProgressoPage.vue';

const ZERADO: MeuProgresso = {
  praticas: 0,
  diasSeguidos: 0,
  minutosTotais: 0,
  aulasConcluidas: 0,
  receitasSalvas: 0,
  semana: { feitas: 0, meta: 3 },
};

async function montar(progresso: MeuProgresso) {
  chamar.mockResolvedValue(progresso);
  const tela = mount(MeuProgressoPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
  await flushPromises();
  return tela;
}

beforeEach(() => {
  chamar.mockReset();
  push.mockReset();
});

describe('Meu progresso (EU-01)', () => {
  it('mostra as seis medidas', async () => {
    const tela = await montar({
      praticas: 12,
      diasSeguidos: 3,
      minutosTotais: 240,
      aulasConcluidas: 4,
      receitasSalvas: 2,
      semana: { feitas: 2, meta: 3 },
    });

    expect(tela.find('[data-medida="praticas"]').text()).toContain('12');
    expect(tela.find('[data-medida="dias-seguidos"]').text()).toContain('3');
    expect(tela.find('[data-medida="tempo"]').text()).toContain('4 h');
    expect(tela.find('[data-medida="aulas"]').text()).toContain('4');
    expect(tela.find('[data-medida="receitas"]').text()).toContain('2');
    expect(tela.find('[data-medida="semana"]').text()).toContain('2 de 3');
  });

  it('o tempo aparece em horas quando passa de duas, e em minutos abaixo disso', async () => {
    const curto = await montar({ ...ZERADO, minutosTotais: 45 });
    expect(curto.find('[data-medida="tempo"]').text()).toContain('45 min');

    const longo = await montar({ ...ZERADO, minutosTotais: 185 });
    expect(longo.find('[data-medida="tempo"]').text()).toContain('3 h 05');
  });

  it('seção 9: nenhuma porcentagem e nenhuma cobrança', async () => {
    const tela = await montar(ZERADO);

    expect(tela.text()).not.toMatch(/%|falh|perdeu|atrasad|deveria/i);
  });

  it('sem nada feito, convida em vez de acusar (JOR-002)', async () => {
    const tela = await montar(ZERADO);

    expect(tela.find('[data-medida="semana"]').text()).toContain('0 de 3');
    expect(tela.text()).toMatch(/começ|primeir/i);
  });

  it('pede o progresso do dia do aparelho', async () => {
    await montar(ZERADO);

    const caminhos = chamar.mock.calls.map(([caminho]) => String(caminho));
    expect(
      caminhos.some((caminho) => /^\/eu\/progresso\?dia=\d{4}-\d{2}-\d{2}$/.test(caminho)),
    ).toBe(true);
  });
});
