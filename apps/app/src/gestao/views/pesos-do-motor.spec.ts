import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

/**
 * Os pesos do motor e a taxonomia da Cozinha (F6.5.12).
 *
 * **ADM-08 — só admin.** Mudar um peso muda a recomendação de todo mundo, de
 * uma vez. O papel que a tela lê vem do aparelho, e quem tem o aparelho pode
 * editá-lo: quem decide de verdade é a API. O que a tela faz é não mostrar
 * porta que não abre.
 *
 * **COZ-04 — apagar termo em uso é recusado.** A API responde 409, e o que
 * ela diz (quantas receitas usam) é o que a pessoa precisa ler para saber o
 * que fazer: um "não foi possível" genérico não diz nada.
 */

const {
  configVigente,
  listarVersoes,
  salvarConfig,
  reverterPara,
  listarTermos,
  criarTermo,
  atualizarTermo,
  removerTermo,
} = vi.hoisted(() => ({
  configVigente: vi.fn(),
  listarVersoes: vi.fn(),
  salvarConfig: vi.fn(),
  reverterPara: vi.fn(),
  listarTermos: vi.fn(),
  criarTermo: vi.fn(),
  atualizarTermo: vi.fn(),
  removerTermo: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: {}, path: '/gestao/motor' }),
}));
vi.mock('@/servicos/api', async (original) => ({
  ...(await original<typeof import('@/servicos/api')>()),
  chamar: vi.fn(),
}));
vi.mock('../servicos/motor', async (original) => ({
  ...(await original<typeof import('../servicos/motor')>()),
  configVigente,
  listarVersoes,
  salvarConfig,
  reverterPara,
}));
vi.mock('../servicos/cozinha', async (original) => ({
  ...(await original<typeof import('../servicos/cozinha')>()),
  listarTermos,
  criarTermo,
  atualizarTermo,
  removerTermo,
}));

import CozinhaDaGestaoPage from './CozinhaDaGestaoPage.vue';
import PesosDoMotorPage from './PesosDoMotorPage.vue';
import { podeAbrirPesos } from '../rotas';
import { ErroDaApi } from '@/servicos/api';
import type { ConfigDoMotor } from '../servicos/motor';

/** Um `ion-input` de mentira que emite `ionInput`. */
const IonInput = defineComponent({
  props: { modelValue: { type: [String, Number], default: '' } },
  emits: ['ionInput'],
  methods: {
    aoDigitar(evento: Event) {
      this.$emit('ionInput', evento);
    },
  },
  template: '<input :value="modelValue" @input="aoDigitar" />',
});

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
  IonInput,
  IonTextarea: { template: '<textarea />' },
  IonSegment: { template: '<div><slot /></div>' },
  IonSegmentButton: { template: '<button><slot /></button>' },
  IonLabel: { template: '<span><slot /></span>' },
};

function configCom(pesos: Partial<ConfigDoMotor['pesos']> = {}): ConfigDoMotor {
  return {
    versao: 'v3',
    pesos: {
      estado: 30,
      objetivoPrincipal: 25,
      objetivosSecundarios: 10,
      perfil: 10,
      ayurveda: 10,
      preferencias: 10,
      historico: 5,
      ...pesos,
    },
    modificadores: {
      continuidade: 10,
      repeticaoOntem: -20,
      repeticaoTresDias: -10,
      fatiaDeDescoberta: 0.2,
    },
    tempo: { tolerancia: 5, aberturaAPartirDe: 30, penalidadeMaxima: 20 },
    aprender: { bonusTrilha: 15 },
    ayurveda: { sinaisParaConfiar: 3 },
    cozinha: { pesos: { objetivo: 40, digestao: 25, ayurveda: 20, horario: 15 } },
    jornada: { sessoesPadrao: 3, janelaDeRevisaoDias: 90 },
    demandaMaximaConservadora: 3,
    diasParaPersistencia: 14,
  };
}

const VERSOES = [
  {
    versao: 'v3',
    baseadaEm: 'v2',
    vigente: true,
    criadoEm: '2026-12-20T10:00:00.000Z',
    autor: null,
  },
  {
    versao: 'v2',
    baseadaEm: 'v1',
    vigente: false,
    criadoEm: '2026-12-10T10:00:00.000Z',
    autor: null,
  },
];

const TERMOS = [
  {
    id: 'c1',
    nome: 'Café da manhã',
    slug: 'cafe',
    icone: null,
    ordem: 1,
    ativo: true,
    _count: { receitas: 2 },
  },
  {
    id: 'c2',
    nome: 'Jantar',
    slug: 'jantar',
    icone: null,
    ordem: 2,
    ativo: true,
    _count: { receitas: 4 },
  },
];

async function montarPesos(pesos: Partial<ConfigDoMotor['pesos']> = {}) {
  configVigente.mockResolvedValue({ versao: 'v3', config: configCom(pesos) });
  const tela = mount(PesosDoMotorPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

async function montarCozinha() {
  const tela = mount(CozinhaDaGestaoPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

beforeEach(() => {
  vi.clearAllMocks();
  listarVersoes.mockResolvedValue(VERSOES);
  salvarConfig.mockResolvedValue({ ...VERSOES[0], versao: 'v4' });
  reverterPara.mockResolvedValue({ ...VERSOES[0], versao: 'v4' });
  listarTermos.mockResolvedValue(TERMOS);
  criarTermo.mockResolvedValue(TERMOS[0]);
  atualizarTermo.mockResolvedValue(TERMOS[0]);
  removerTermo.mockResolvedValue(undefined);
});

describe('os pesos do motor', () => {
  // ADM-08: só admin. O papel guardado no aparelho é editável, então quem
  // decide é a API; a tela só evita mostrar porta que não abre.
  it('professor e master não abrem a tela de pesos', () => {
    for (const papel of ['PROFESSOR', 'MASTER']) {
      expect(podeAbrirPesos(papel)).toBe(false);
    }
    expect(podeAbrirPesos('ADMIN')).toBe(true);
  });

  it('avisa quando um grupo de pesos não soma 100', async () => {
    // 50 + 20, e o resto zerado: 70.
    const tela = await montarPesos({
      estado: 50,
      objetivoPrincipal: 20,
      objetivosSecundarios: 0,
      perfil: 0,
      ayurveda: 0,
      preferencias: 0,
      historico: 0,
    });

    expect(tela.get('[data-soma-errada="pesos"]').text()).toContain('70');
  });

  it('com a soma errada, não manda nada para a API', async () => {
    const tela = await montarPesos({ estado: 50, historico: 0 });

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(salvarConfig).not.toHaveBeenCalled();
  });

  it('somando 100, salva como versão nova', async () => {
    const tela = await montarPesos();

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(salvarConfig).toHaveBeenCalledOnce();
    expect(tela.text()).toContain('v4');
  });

  // As regras SEG-* e EST-* vêm da Matriz e a API recusa recebê-las de volta.
  it('não devolve à API as regras que o editor nem mostra', async () => {
    configVigente.mockResolvedValue({
      versao: 'v3',
      config: { ...configCom(), seguranca: { SEG_001: true }, estado: { EST_005: 2 } },
    });
    const tela = mount(PesosDoMotorPage, { global: { stubs: ionicos } });
    await flushPromises();

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    const [corpo] = salvarConfig.mock.calls.at(0) ?? [];
    expect(corpo).not.toHaveProperty('seguranca');
    expect(corpo).not.toHaveProperty('estado');
    expect(corpo).not.toHaveProperty('versao');
  });

  it('voltar a uma versão pede confirmação antes', async () => {
    const tela = await montarPesos();

    await tela.get('[data-reverter="v2"]').trigger('click');
    expect(reverterPara).not.toHaveBeenCalled();

    await tela.get('[data-confirmar-reversao]').trigger('click');
    await flushPromises();

    expect(reverterPara).toHaveBeenCalledWith('v2');
  });
});

describe('a taxonomia da Cozinha', () => {
  it('acrescenta um termo novo', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-campo="novo-termo"] input').setValue('Lanche da tarde');
    await tela.get('[data-acrescentar]').trigger('click');
    await flushPromises();

    // A ordem que vai junto é assunto do teste "entra depois do último".
    expect(criarTermo).toHaveBeenCalledWith(
      'categorias',
      expect.objectContaining({ nome: 'Lanche da tarde' }),
    );
  });

  it('não acrescenta termo sem nome', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-acrescentar]').trigger('click');
    await flushPromises();

    expect(criarTermo).not.toHaveBeenCalled();
  });

  it('renomear avisa que o endereço do filtro muda junto', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-termo="c1"] [data-renomear]').trigger('click');
    expect(tela.get('[data-aviso-endereco]').text()).toContain('endereço');

    await tela.get('[data-campo="renomeio"] input').setValue('Café');
    await tela.get('[data-confirmar-renomeio]').trigger('click');
    await flushPromises();

    expect(atualizarTermo).toHaveBeenCalledWith('categorias', 'c1', { nome: 'Café' });
  });

  it('reordenar manda a ordem nova dos dois termos que trocaram', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-termo="c2"] [data-subir]').trigger('click');
    await flushPromises();

    expect(atualizarTermo).toHaveBeenCalledWith('categorias', 'c2', { ordem: 1 });
    expect(atualizarTermo).toHaveBeenCalledWith('categorias', 'c1', { ordem: 2 });
  });

  it('desativar tira o filtro do app sem apagar as receitas', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-termo="c1"] [data-alternar-ativo]').trigger('click');
    await flushPromises();

    expect(atualizarTermo).toHaveBeenCalledWith('categorias', 'c1', { ativo: false });
  });

  /*
   * Reordenar são dois PATCH, e o primeiro já foi aplicado quando o segundo
   * falha: os dois termos ficam com a mesma ordem no servidor. Se a tela não
   * recarregar, ela segue mostrando uma ordem que o banco não tem, e quem
   * reordenou não fica sabendo.
   */
  it('reordenar que falha no meio recarrega a lista do servidor', async () => {
    atualizarTermo.mockResolvedValueOnce(TERMOS[1]).mockRejectedValueOnce(new Error('sem rede'));

    const tela = await montarCozinha();
    const chamadasAntes = listarTermos.mock.calls.length;
    await tela.get('[data-termo="c2"] [data-subir]').trigger('click');
    await flushPromises();

    expect(listarTermos.mock.calls.length).toBeGreaterThan(chamadasAntes);
    expect(tela.get('.gestao-erro').text()).toContain('sem rede');
  });

  /*
   * O termo novo entra no fim, não na frente. O schema tem `ordem Int
   * @default(0)`: sem mandar a ordem, o filtro novo aparece antes de todos no
   * app do aluno — e dois termos criados seguidos ficam ambos em 0, o que faz
   * as setas de reordenar trocarem 0 por 0 e não fazerem nada.
   */
  it('o termo novo entra depois do último, não na frente', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-campo="novo-termo"] input').setValue('Lanche da tarde');
    await tela.get('[data-acrescentar]').trigger('click');
    await flushPromises();

    expect(criarTermo).toHaveBeenCalledWith('categorias', {
      nome: 'Lanche da tarde',
      ordem: 3,
    });
  });

  /*
   * O ícone é o que distingue um chip do outro na aba Cozinha do aluno. O
   * painel apagado tinha o seletor; sem ele aqui, toda categoria criada daqui
   * em diante cai no mesmo fallback de folha e não há onde trocar.
   */
  it('dá para escolher o ícone de um termo', async () => {
    const tela = await montarCozinha();

    await tela.get('[data-termo="c1"] [data-renomear]').trigger('click');
    await tela.get('[data-campo="icone"] select').setValue('cafe-outline');
    await tela.get('[data-confirmar-renomeio]').trigger('click');
    await flushPromises();

    expect(atualizarTermo).toHaveBeenCalledWith('categorias', 'c1', {
      nome: 'Café da manhã',
      icone: 'cafe-outline',
    });
  });

  // COZ-04: apagar termo em uso é recusado, não avisado.
  it('explica a recusa de apagar um termo em uso', async () => {
    removerTermo.mockRejectedValue(new ErroDaApi(409, 'Em uso por 4 receitas'));

    const tela = await montarCozinha();
    await tela.get('[data-termo="c1"] [data-remover]').trigger('click');
    await tela.get('[data-confirmar-remocao]').trigger('click');
    await flushPromises();

    expect(tela.get('.gestao-erro').text()).toContain('4 receitas');
  });
});
