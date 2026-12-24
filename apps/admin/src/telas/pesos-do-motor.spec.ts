import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const CONFIG = {
  versao: 'v1',
  pesos: {
    estado: 30,
    objetivoPrincipal: 25,
    objetivosSecundarios: 10,
    perfil: 10,
    ayurveda: 10,
    preferencias: 10,
    historico: 5,
  },
  modificadores: {
    continuidade: 10,
    repeticaoOntem: -15,
    repeticaoTresDias: -8,
    fatiaDeDescoberta: 0.15,
  },
  tempo: { tolerancia: 5, aberturaAPartirDe: 60, penalidadeMaxima: 15 },
  aprender: { bonusTrilha: 10 },
  ayurveda: { sinaisParaConfiar: 2 },
  cozinha: { pesos: { objetivo: 40, digestao: 25, ayurveda: 20, horario: 15 } },
  jornada: { sessoesPadrao: 3, janelaDeRevisaoDias: 30 },
  demandaMaximaConservadora: 2,
  diasParaPersistencia: 3,
  // A API devolve o Json inteiro do banco, estas duas listas inclusive. Elas
  // ficam aqui de propósito: sem elas o teste não reproduz o que a tela recebe,
  // e foi essa diferença que deixou o editor sem conseguir salvar.
  seguranca: [{ id: 'SEG-001', quando: 'dor-lombar-forte', acao: 'excluir' }],
  estado: [{ id: 'EST-005', quando: 'energia-baixa', acao: 'suavizar' }],
};

vi.mock('../servicos/motor.js', async () => {
  const real = await vi.importActual<typeof import('../servicos/motor.js')>('../servicos/motor.js');
  return {
    ...real,
    configVigente: vi.fn(async () => ({ versao: 'v1', config: structuredClone(CONFIG) })),
    listarVersoes: vi.fn(async () => [
      {
        versao: 'v2',
        baseadaEm: 'v1',
        vigente: true,
        criadoEm: '2026-12-24T01:00:00.000Z',
        autor: { nome: 'Leonardo' },
      },
      {
        versao: 'v1',
        baseadaEm: null,
        vigente: false,
        criadoEm: '2026-12-01T01:00:00.000Z',
        autor: null,
      },
    ]),
    salvarConfig: vi.fn(async () => ({
      versao: 'v3',
      baseadaEm: 'v2',
      vigente: true,
      criadoEm: '2026-12-24T02:00:00.000Z',
      autor: null,
    })),
    reverterPara: vi.fn(),
  };
});

import PesosDoMotor from './PesosDoMotor.vue';
import { salvarConfig as salvarReal } from '../servicos/motor.js';

const salvarConfig = vi.mocked(salvarReal);

/** O editor de pesos do motor (ADM-08). */
describe('Pesos do motor', () => {
  beforeEach(() => salvarConfig.mockClear());

  async function montar() {
    const wrapper = mount(PesosDoMotor, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    return wrapper;
  }

  it('mostra a soma de cada grupo de pesos', async () => {
    const wrapper = await montar();
    const somas = wrapper.findAll('[data-soma]').map((no) => no.text());

    expect(somas).toContain('100');
    expect(somas.length).toBe(2);
  });

  it('ADM-08: o botão de salvar desabilita enquanto a soma não é 100', async () => {
    const wrapper = await montar();
    const salvar = wrapper.find('button[type=submit]');
    expect(salvar.attributes('disabled')).toBeUndefined();

    await wrapper.find('input[name=pesos-estado]').setValue(31);

    expect(wrapper.find('button[type=submit]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-soma-pesos]').text()).toBe('101');
  });

  it('ADM-08: com a soma errada, nada é mandado para a API', async () => {
    const wrapper = await montar();
    await wrapper.find('input[name=cozinha-objetivo]').setValue(39);
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(salvarConfig).not.toHaveBeenCalled();
  });

  it('ADM-08: salvar manda os dois grupos de pesos', async () => {
    const wrapper = await montar();
    await wrapper.find('input[name=pesos-estado]').setValue(25);
    await wrapper.find('input[name=pesos-objetivoPrincipal]').setValue(30);

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(salvarConfig).toHaveBeenCalledTimes(1);
    const corpo = salvarConfig.mock.calls[0]?.[0];
    expect(corpo?.pesos).toMatchObject({ estado: 25, objetivoPrincipal: 30 });
    expect(corpo?.cozinha?.pesos).toMatchObject({ objetivo: 40 });
  });

  it('ADM-08: o corpo não leva de volta as regras que a API recusa', async () => {
    // A API devolve a config inteira e recusa com 400 quem lhe mandar
    // `seguranca` ou `estado` de volta. Mandar o que foi lido deixaria o
    // editor sem conseguir salvar nada.
    const wrapper = await montar();
    await wrapper.find('input[name=pesos-estado]').setValue(25);
    await wrapper.find('input[name=pesos-objetivoPrincipal]').setValue(30);

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    const corpo = salvarConfig.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(Object.keys(corpo)).not.toContain('seguranca');
    expect(Object.keys(corpo)).not.toContain('estado');
    expect(Object.keys(corpo)).not.toContain('versao');
  });

  it('ADM-08: o histórico lista as versões e marca a vigente', async () => {
    const wrapper = await montar();
    const texto = wrapper.text();

    expect(texto).toContain('v2');
    expect(texto).toContain('v1');
    expect(wrapper.findAll('[data-vigente]').length).toBe(1);
  });

  it('ADM-08: não oferece voltar para a versão que já está valendo', async () => {
    const wrapper = await montar();
    const botoes = wrapper.findAll('button[data-reverter]');

    expect(botoes.length).toBe(1);
    expect(botoes[0]?.attributes('data-reverter')).toBe('v1');
  });

  it('as regras de segurança não aparecem como editáveis', async () => {
    const wrapper = await montar();

    // SEG-* e EST-* vêm da Matriz e não se editam pelo painel. Mostrar um
    // campo que a API recusa seria pior do que não mostrar nada.
    expect(wrapper.find('input[name=seguranca]').exists()).toBe(false);
    expect(wrapper.find('input[name=estado]').exists()).toBe(false);
  });
});
