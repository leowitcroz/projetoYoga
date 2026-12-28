import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

/**
 * A ficha da prática no celular (F6.5.8, ADM-02 e ADM-03).
 *
 * Duas regras que o painel antigo deixava para a API descobrir:
 *
 * - **ADM-02**: os blocos têm de somar a duração. Lá, quem errasse a soma só
 *   descobria depois de apertar salvar e perder a resposta inteira.
 * - **ADM-03**: as marcas sensíveis eram caixas desmarcadas. Uma invertida
 *   que ninguém lembrou de marcar passava como prática sem invertida — e o
 *   SEG-001 depende dessa marca para não recomendá-la a quem tem pressão
 *   alta. Aqui a pergunta nasce sem resposta e salvar exige respondê-la.
 */

const {
  replace,
  buscarConteudo,
  criarConteudo,
  atualizarConteudo,
  enviarParaRevisao,
  listarTrilhas,
} = vi.hoisted(() => ({
  replace: vi.fn(),
  buscarConteudo: vi.fn(),
  criarConteudo: vi.fn(),
  atualizarConteudo: vi.fn(),
  enviarParaRevisao: vi.fn(),
  listarTrilhas: vi.fn(),
}));

const rota = { params: {} as Record<string, string> };

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  useRoute: () => rota,
}));
vi.mock('@/servicos/api', async (original) => ({
  ...(await original<typeof import('@/servicos/api')>()),
  chamar: vi.fn(),
}));
vi.mock('../servicos/conteudos', async (original) => ({
  ...(await original<typeof import('../servicos/conteudos')>()),
  buscarConteudo,
  criarConteudo,
  atualizarConteudo,
  enviarParaRevisao,
}));
vi.mock('../servicos/trilhas', async (original) => ({
  ...(await original<typeof import('../servicos/trilhas')>()),
  listarTrilhas,
}));

import FichaDaPraticaPage from './FichaDaPraticaPage.vue';
import { ErroDaApi } from '@/servicos/api';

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
  IonInput: campoStub('input'),
  IonTextarea: campoStub('textarea'),
};

/** Um `ion-input` ou `ion-textarea` de mentira que emite `ionInput`. */
function campoStub(tag: 'input' | 'textarea') {
  return defineComponent({
    props: { modelValue: { type: [String, Number], default: '' } },
    emits: ['ionInput'],
    methods: {
      aoDigitar(evento: Event) {
        this.$emit('ionInput', evento);
      },
    },
    template: `<${tag} :value="modelValue" @input="aoDigitar" />`,
  });
}

/** Um nivel da escala de uma marca, pelo indice. */
function nivelDaMarca(tela: ReturnType<typeof mount>, marca: string, indice: number) {
  const botao = tela.findAll(`[data-marca="${marca}"] button`)[indice];
  if (!botao) throw new Error(`a escala de ${marca} nao tem o nivel ${indice}`);
  return botao;
}

async function montar(id?: string) {
  rota.params = id ? { id } : {};
  const tela = mount(FichaDaPraticaPage, { global: { stubs: ionicos } });
  await flushPromises();
  return tela;
}

/**
 * Responde as quatro marcas sensiveis, que nascem em branco de proposito.
 *
 * Tres sao sim/nao. A quarta e a demanda cardiovascular, que e escala de 0 a
 * 3 e nao pergunta de sim ou nao: o SEG-010 bloqueia cirurgia recente ja no
 * nivel 2, entao "nao e alta" nao pode virar zero.
 */
async function responderSeguranca(tela: Awaited<ReturnType<typeof montar>>) {
  for (const marca of tela.findAll('[data-marca-nao]')) {
    await marca.trigger('click');
  }
  await nivelDaMarca(tela, 'demandaAlta', 0).trigger('click');
}

async function preencherOMinimo(tela: Awaited<ReturnType<typeof montar>>) {
  await tela.get('[data-campo="titulo"] input').setValue('Hatha da manhã');
  await tela.get('[data-campo="duracao"] input').setValue('30');
  await responderSeguranca(tela);
}

beforeEach(() => {
  vi.clearAllMocks();
  listarTrilhas.mockResolvedValue([]);
  criarConteudo.mockResolvedValue({ id: 'nova-1' });
  atualizarConteudo.mockResolvedValue(undefined);
  enviarParaRevisao.mockResolvedValue(undefined);
});

describe('a ficha da prática', () => {
  // ADM-02: a soma dos blocos tem de bater com a duração, senão a tela da
  // prática mente para o aluno sobre a própria aula.
  it('recusa salvar quando os blocos não somam a duração', async () => {
    const tela = await montar();
    await preencherOMinimo(tela);

    await tela.get('[data-novo-bloco]').trigger('click');
    await tela.get('[data-bloco="0"] [data-minutos] input').setValue('20');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarConteudo).not.toHaveBeenCalled();
    expect(tela.get('[data-erro-blocos]').text()).toContain('20 de 30');
  });

  it('com os blocos somando a duração, salva', async () => {
    const tela = await montar();
    await preencherOMinimo(tela);

    await tela.get('[data-novo-bloco]').trigger('click');
    await tela.get('[data-bloco="0"] [data-minutos] input').setValue('30');
    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarConteudo).toHaveBeenCalledOnce();
    expect(tela.find('[data-erro-blocos]').exists()).toBe(false);
  });

  // ADM-03: carga que exige marcação explícita não passa em branco.
  it('exige marcar invertida, retenção, demanda alta e gestação', async () => {
    const tela = await montar();
    await tela.get('[data-campo="titulo"] input').setValue('Hatha da manhã');

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(criarConteudo).not.toHaveBeenCalled();
    expect(tela.find('[data-erro-seguranca]').exists()).toBe(true);
    expect(tela.findAll('[data-marca-sem-resposta]')).toHaveLength(4);
  });

  it('respondida, a marca sai da lista de pendências', async () => {
    const tela = await montar();
    await tela.get('[data-campo="titulo"] input').setValue('Hatha da manhã');
    await tela.get('[data-marca="invertida"] [data-marca-sim]').trigger('click');

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    expect(tela.findAll('[data-marca-sem-resposta]')).toHaveLength(3);
  });

  it('o que o professor respondeu chega à API', async () => {
    const tela = await montar();
    await tela.get('[data-campo="titulo"] input').setValue('Hatha da manhã');
    await tela.get('[data-campo="duracao"] input').setValue('30');
    await tela.get('[data-marca="invertida"] [data-marca-sim]').trigger('click');
    await tela.get('[data-marca="retencaoRespiratoria"] [data-marca-nao]').trigger('click');
    await nivelDaMarca(tela, 'demandaAlta', 2).trigger('click');
    await tela.get('[data-marca="gestacao"] [data-marca-nao]').trigger('click');

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    const [ficha] = criarConteudo.mock.calls.at(0) ?? [];
    expect(ficha).toMatchObject({
      titulo: 'Hatha da manhã',
      duracaoMin: 30,
      seguranca: expect.objectContaining({
        invertida: true,
        retencaoRespiratoria: false,
        demandaCardiovascular: 2,
      }),
    });
  });

  /*
   * Os campos de texto opcionais nascem como string vazia na ficha em branco,
   * e o DTO da API exige 2 caracteres quando o campo vem. Mandar "" é mandar
   * um campo inválido: a prática inteira é recusada por um campo que a pessoa
   * nem preencheu.
   */
  it('campo de texto vazio não vai para a API', async () => {
    const tela = await montar();
    await preencherOMinimo(tela);

    await tela.get('[data-salvar]').trigger('click');
    await flushPromises();

    const [ficha] = criarConteudo.mock.calls.at(0) ?? [];
    for (const campo of ['professor', 'capaUrl', 'videoUrl', 'trilhaId']) {
      expect({ campo, valor: (ficha as Record<string, unknown>)[campo] }).toEqual({
        campo,
        valor: undefined,
      });
    }
  });

  // Review Focus: a API responde 403 na prática de outro professor.
  it('diz em português quando a prática é de outro professor', async () => {
    buscarConteudo.mockRejectedValue(new ErroDaApi(403, 'Forbidden'));

    const tela = await montar('de-outro');

    expect(tela.get('[data-sem-acesso]').text()).toContain('não é sua');
    expect(tela.find('[data-salvar]').exists()).toBe(false);
  });

  it('a prática que existe abre com os valores dela, e as marcas já respondidas', async () => {
    buscarConteudo.mockResolvedValue({
      titulo: 'Vinyasa da tarde',
      modalidade: 'vinyasa',
      area: 'asanas',
      duracaoMin: 45,
      nivelTecnico: 3,
      demandaFisica: 3,
      status: 'RASCUNHO',
      seguranca: { invertida: true, retencaoRespiratoria: false, demandaCardiovascular: 2 },
      objetivos: { forca: 2 },
      caracteristicas: {},
    });

    const tela = await montar('p1');

    expect((tela.get('[data-campo="titulo"] input').element as HTMLInputElement).value).toBe(
      'Vinyasa da tarde',
    );
    expect(tela.findAll('[data-marca-sem-resposta]')).toHaveLength(0);
  });

  it('em revisão, não oferece enviar de novo', async () => {
    buscarConteudo.mockResolvedValue({
      titulo: 'Vinyasa da tarde',
      modalidade: 'vinyasa',
      area: 'asanas',
      duracaoMin: 45,
      nivelTecnico: 3,
      demandaFisica: 3,
      status: 'EM_REVISAO',
      seguranca: {},
      objetivos: {},
      caracteristicas: {},
    });

    const tela = await montar('p1');

    expect(tela.find('[data-enviar]').exists()).toBe(false);
  });
});
