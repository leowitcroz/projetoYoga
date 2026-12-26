import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MetricasDoPainel from './MetricasDoPainel.vue';
import type { Metricas as Dados } from '../servicos/metricas.js';

/**
 * ADM-09 pelo lado da tela.
 *
 * As oito métricas aparecem, e quando uma métrica por conteúdo não pode ser
 * mostrada a tela diz por quê: faltar gente é diferente de não ter acontecido
 * nada, e um espaço vazio não distingue os dois.
 */

const resposta = vi.hoisted(() => ({ atual: null as Dados | null }));

vi.mock('../servicos/metricas.js', async () => {
  const real =
    await vi.importActual<typeof import('../servicos/metricas.js')>('../servicos/metricas.js');
  return { ...real, buscarMetricas: vi.fn(() => Promise.resolve(resposta.atual)) };
});

const CHEIO: Dados = {
  janelaDias: 30,
  agregacaoSuficiente: true,
  taxaDeConclusao: { concluidas: 40, iniciadas: 52 },
  trocaDeRecomendacao: { trocadas: 0, recomendadas: 61 },
  conclusaoPorDuracao: [{ faixa: '20-30', concluidas: 22 }],
  retornoSemanal: [{ semana: '2026-W52', alunos: 9 }],
  avancoEmTrilhas: [{ trilhaId: 'T1', titulo: 'Mobilidade', alunosQueAvancaram: 7 }],
  feedbackDeIntensidade: { leveDemais: 3, naMedida: 30, pesadaDemais: 7 },
  usoPorHorario: [
    { faixa: 'manha', praticas: 10 },
    { faixa: 'tarde', praticas: 12 },
    { faixa: 'noite', praticas: 18 },
  ],
  consumoCruzado: { praticou: 20, tambemAprendeu: 11, tambemCozinhou: 6 },
};

async function abrir() {
  const tela = mount(MetricasDoPainel);
  await flushPromises();
  return tela;
}

describe('ADM-09 — métricas no painel', () => {
  beforeEach(() => {
    resposta.atual = { ...CHEIO };
  });

  it('ADM-09: as oito métricas aparecem na tela', async () => {
    const tela = await abrir();

    expect(tela.findAll('[data-metrica]')).toHaveLength(8);
  });

  it('ADM-09: cada cartão traz a pergunta que a métrica responde', async () => {
    const tela = await abrir();

    expect(tela.text()).toContain('As recomendações cabem na rotina?');
    expect(tela.text()).toContain('Prática leva a Aprender, Ayurveda e Cozinha?');
  });

  it('ADM-09: sem agregação suficiente, a tela explica por que a linha não aparece', async () => {
    resposta.atual = { ...CHEIO, conclusaoPorDuracao: [], avancoEmTrilhas: [] };

    const tela = await abrir();
    const texto = tela.find('[data-metrica="conclusaoPorDuracao"]').text();

    expect(texto).toMatch(/5 ou mais alunos/);
  });

  it('PRIV-02: com menos de cinco alunos, a tela não mostra número nenhum', async () => {
    // O piso vale para o recorte inteiro. Mostrar "0 de 0" com a promessa de
    // que nenhuma linha descreve uma pessoa seria trocar um número falso por
    // outro: a tela diz o que houve.
    resposta.atual = { ...CHEIO, agregacaoSuficiente: false };

    const tela = await abrir();

    expect(tela.findAll('[data-metrica]')).toHaveLength(0);
    expect(tela.find('[data-sem-agregacao]').text()).toMatch(/5 alunos/);
  });

  it('PRIV-02: a tela não tem onde mostrar aluno nem dado de saúde', async () => {
    const tela = await abrir();

    expect(tela.text()).not.toMatch(/@|dor|humor|condi[çc]/i);
  });
});
