import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResultadoDia } from '@life/shared';

/**
 * O check-in do dia, na Home (F4.16, CHK-01 a CHK-04).
 *
 * O check-in e a recomendação moram na mesma tela: a pessoa responde e vê a
 * prática aparecer embaixo. Estes testes prendem o que o requisito fixa — a
 * pergunta de onde dói, a correção no mesmo dia, as sete perguntas antes da
 * recomendação — e não a aparência.
 */

const push = vi.fn();
const chamar = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import AreaDoClientePage from './AreaDoClientePage.vue';
import { checkin, recomecar } from '@/servicos/checkin-do-dia';
import { recomendacao } from '@/servicos/pratica-de-hoje';
import { sessao } from '@/servicos/sessao';

function montar() {
  return mount(AreaDoClientePage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
        CapaDaPratica: { template: '<div />' },
      },
    },
  });
}

/** Responde as perguntas que estão na tela e toca em Continuar, até o fim. */
async function responderTudo(tela: ReturnType<typeof montar>, dor = 'nenhuma') {
  for (let volta = 0; volta < 5; volta += 1) {
    const perguntas = tela.findAll('.dupla');
    if (perguntas.length === 0) break;

    for (const bloco of perguntas) {
      const opcoes = bloco.findAll('.opcao');
      // A pergunta sobre dor é a única cuja resposta muda o fluxo: a terceira
      // opção é "forte", a primeira é "nenhuma".
      const qual = bloco.text().toLowerCase().includes('dor') && dor !== 'nenhuma' ? 2 : 0;
      await opcoes[qual]?.trigger('click');
    }

    await tela.find('.continuar').trigger('click');
    await flushPromises();
  }
}

describe('Check-in na Home', () => {
  beforeEach(async () => {
    push.mockClear();
    chamar.mockReset();
    localStorage.clear();
    recomendacao.value = null;
    sessao.value = {
      accessToken: 'a',
      refreshToken: 'r',
      expiraEm: Date.now() + 60_000,
      usuario: { id: 'u1', nome: 'Leonardo Teste', email: 'leo@life.local' },
    };
    await recomecar();
  });

  it('CHK-01: começa perguntando, sem recomendação nenhuma', async () => {
    const tela = montar();
    await flushPromises();

    expect(tela.find('.dupla').exists()).toBe(true);
    expect(tela.find('[data-secao="pratica"]').exists()).toBe(false);
  });

  it('CHK-03: a pergunta de onde dói só aparece para quem tem dor', async () => {
    const tela = montar();
    await flushPromises();

    await responderTudo(tela, 'nenhuma');

    expect(tela.find('.regioes').exists()).toBe(false);
  });

  it('CHK-03: quem tem dor é perguntado onde antes de seguir', async () => {
    const tela = montar();
    await flushPromises();

    await responderTudo(tela, 'forte');

    const regioes = tela.find('.regioes');
    expect(regioes.exists()).toBe(true);
    // SEG-R03: a tela avisa, sem diagnosticar nem prometer.
    expect(tela.text()).toContain('profissional de saúde');
  });

  it('CHK-01: só depois das sete respostas a tela pede o tempo', async () => {
    const tela = montar();
    await flushPromises();

    expect(tela.find('.tempos').exists()).toBe(false);

    await responderTudo(tela, 'nenhuma');

    expect(Object.keys(checkin.respostas)).toHaveLength(7);
    expect(tela.find('.tempos').exists()).toBe(true);
  });

  it('CHK-04: dá para corrigir uma resposta no mesmo dia', async () => {
    const tela = montar();
    await flushPromises();

    await responderTudo(tela, 'nenhuma');
    const antes = checkin.respostas.sono;

    // O resumo é editável: tocar num cartão devolve aquela pergunta.
    const cartoes = tela.findAll('.cartao');
    await cartoes[0]?.trigger('click');
    await flushPromises();

    expect(checkin.respostas.sono).toBeUndefined();
    expect(tela.find('.dupla').exists()).toBe(true);

    const opcoes = tela.findAll('.opcao');
    await opcoes[2]?.trigger('click');
    await tela.find('.continuar').trigger('click');
    await flushPromises();

    expect(checkin.respostas.sono).toBeDefined();
    expect(checkin.respostas.sono).not.toBe(antes);
  });

  it('CHK-04: corrigir uma resposta joga fora a recomendação antiga', async () => {
    // A recomendação foi montada com as respostas de antes: mantê-la na tela
    // seria mostrar uma decisão que o motor não tomaria mais.
    const tela = montar();
    await flushPromises();
    await responderTudo(tela, 'nenhuma');

    recomendacao.value = { estadoFuncional: 'tensao', jaPraticouHoje: false } as ResultadoDia;
    await tela.vm.$nextTick();

    await tela.findAll('.cartao')[0]?.trigger('click');
    await flushPromises();

    expect(recomendacao.value).toBeNull();
  });

  it('CHK-01: pedir a prática manda o check-in e traz a recomendação', async () => {
    chamar.mockResolvedValue({ estadoFuncional: 'tensao', jaPraticouHoje: false });

    const tela = montar();
    await flushPromises();
    await responderTudo(tela, 'nenhuma');

    await tela.findAll('.tempo')[0]?.trigger('click');
    await tela.find('.principal').trigger('click');
    await flushPromises();

    // Fora a leitura do progresso, que a Home faz ao montar por causa da
    // revisão de objetivo (EU-03), a ordem é: grava o check-in, pede o dia.
    const caminhos = chamar.mock.calls
      .map(([caminho]) => String(caminho))
      .filter((caminho) => !caminho.startsWith('/eu/'));
    expect(caminhos[0]).toBe('/checkin');
    expect(caminhos[1]).toContain('/hoje?dia=');
  });
});
