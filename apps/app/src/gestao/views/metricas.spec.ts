import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * As métricas na área de gestão (F6.5.11, ADM-09).
 *
 * O piso de agregação da Fase 6 é o que esta tela não pode perder na mudança
 * de lugar: com menos de cinco alunos distintos, a conta descreve uma pessoa.
 * Mostrar "0 de 0" embaixo da promessa de que nenhuma linha descreve ninguém
 * seria trocar um número falso por outro — por isso o recorte pequeno mostra
 * o recado, e nenhum número.
 */

const { buscarMetricas } = vi.hoisted(() => ({ buscarMetricas: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: {}, path: '/gestao/metricas' }),
}));
vi.mock('@/servicos/api', async (original) => ({
  ...(await original<typeof import('@/servicos/api')>()),
  chamar: vi.fn(),
}));
vi.mock('../servicos/metricas', async (original) => ({
  ...(await original<typeof import('../servicos/metricas')>()),
  buscarMetricas,
}));

import MetricasPage from './MetricasPage.vue';
import type { Metricas } from '../servicos/metricas';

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
};

const VAZIO: Metricas = {
  janelaDias: 30,
  agregacaoSuficiente: false,
  taxaDeConclusao: { concluidas: 0, iniciadas: 0 },
  trocaDeRecomendacao: { trocadas: 0, recomendadas: 0 },
  conclusaoPorDuracao: [],
  retornoSemanal: [],
  avancoEmTrilhas: [],
  feedbackDeIntensidade: { leveDemais: 0, naMedida: 0, pesadaDemais: 0 },
  usoPorHorario: [],
  consumoCruzado: { praticou: 0, tambemAprendeu: 0, tambemCozinhou: 0 },
};

const CHEIO: Metricas = {
  janelaDias: 30,
  agregacaoSuficiente: true,
  taxaDeConclusao: { concluidas: 42, iniciadas: 60 },
  trocaDeRecomendacao: { trocadas: 7, recomendadas: 60 },
  conclusaoPorDuracao: [
    { faixa: '15-30', concluidas: 18 },
    { faixa: '30-45', concluidas: 24 },
  ],
  retornoSemanal: [{ semana: '2026-W50', alunos: 11 }],
  avancoEmTrilhas: [{ trilhaId: 't1', titulo: 'Mobilidade da coluna', alunosQueAvancaram: 6 }],
  feedbackDeIntensidade: { leveDemais: 3, naMedida: 31, pesadaDemais: 8 },
  usoPorHorario: [
    { faixa: 'manha', praticas: 30 },
    { faixa: 'noite', praticas: 12 },
  ],
  consumoCruzado: { praticou: 25, tambemAprendeu: 9, tambemCozinhou: 14 },
};

async function montar() {
  const tela = mount(MetricasPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('as métricas da gestão', () => {
  // Review Focus: o piso de agregação da Fase 6 tem de sobreviver à mudança
  // de tela. Recorte pequeno mostra recado, não zeros.
  it('recorte pequeno mostra o recado, e nenhum número', async () => {
    buscarMetricas.mockResolvedValue(VAZIO);

    const tela = await montar();

    expect(tela.get('[data-sem-agregacao]').text()).toContain('5 alunos');
    expect(tela.find('[data-metrica]').exists()).toBe(false);
  });

  it('mostra as oito métricas quando o recorte dá (ADM-09)', async () => {
    buscarMetricas.mockResolvedValue(CHEIO);

    const tela = await montar();

    expect(tela.findAll('[data-metrica]')).toHaveLength(8);
  });

  it('cada métrica vem com a pergunta que ela responde', async () => {
    buscarMetricas.mockResolvedValue(CHEIO);

    const tela = await montar();

    expect(tela.get('[data-metrica="taxaDeConclusao"]').text()).toContain(
      'As recomendações cabem na rotina?',
    );
    expect(tela.get('[data-metrica="consumoCruzado"]').text()).toContain('Prática leva a Aprender');
  });

  it('a métrica por conteúdo sem gente diz por que está vazia', async () => {
    buscarMetricas.mockResolvedValue({ ...CHEIO, avancoEmTrilhas: [] });

    const tela = await montar();

    // Faltar gente é diferente de não ter acontecido nada, e um espaço vazio
    // não distingue os dois.
    expect(tela.get('[data-metrica="avancoEmTrilhas"]').text()).toContain('5 ou mais alunos');
  });

  it('o cabeçalho afirma que nenhuma linha descreve uma pessoa', async () => {
    buscarMetricas.mockResolvedValue(CHEIO);

    const tela = await montar();

    expect(tela.text()).toContain('nenhuma linha aqui descreve uma pessoa');
  });

  it('quando a API falha, diz isso em português e não mostra número nenhum', async () => {
    buscarMetricas.mockRejectedValue(new Error('rede'));

    const tela = await montar();

    expect(tela.get('[data-erro]').text()).toContain('Não conseguimos carregar');
    expect(tela.find('[data-metrica]').exists()).toBe(false);
  });
});
