import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Aula } from '@/servicos/catalogo';

/**
 * Eventos de uso na ficha da prática (PRA-06).
 *
 * Iniciou, concluiu e interrompeu (com tempo) são o que o histórico do motor
 * lê (MOT-07). Antes do F4.13 a ficha salvava onde o vídeo parou, mas não
 * dizia à API que houve prática: a Home de amanhã não tinha como saber.
 */

const push = vi.fn();
const back = vi.fn();
const chamar = vi.fn();
let saindo: (() => Promise<unknown> | unknown) | undefined;

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
  useRoute: () => ({ params: { id: 'PRA-01' }, query: {} }),
  onBeforeRouteLeave: (acao: () => Promise<unknown> | unknown) => {
    saindo = acao;
  },
}));

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

const AULA: Aula = {
  id: 'PRA-01',
  titulo: 'Hatha suave',
  modalidade: 'hatha',
  duracaoMin: 20,
  nivelTecnico: 1,
  demandaFisica: 1,
  area: 'asanas',
  objetivos: { mobilidade: 3 },
  videoProvedor: 'arquivo',
  videoId: 'https://exemplo.test/aula.mp4',
};

vi.mock('@/servicos/catalogo', async () => {
  const real = await vi.importActual<typeof import('@/servicos/catalogo')>('@/servicos/catalogo');
  return {
    ...real,
    buscarAula: vi.fn(async () => AULA),
    salvarProgressoDaPratica: vi.fn(async () => undefined),
  };
});

import AulaPage from './AulaPage.vue';
import { checkin } from '@/servicos/checkin-do-dia';

/** Os eventos que a ficha mandou, na ordem. */
function tiposEnviados(): string[] {
  return chamar.mock.calls
    .filter(([caminho]) => String(caminho).endsWith('/eventos'))
    .map(([, opcoes]) => String((opcoes as { corpo: { tipo: string } }).corpo.tipo));
}

function montar() {
  return mount(AulaPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
        CapaDaPratica: { template: '<div />' },
        VideoPlayer: {
          template: '<div class="player-stub" />',
          methods: {
            posicaoAtual: () => ({ segundos: 300, duracao: 1200 }),
            pausar: () => undefined,
          },
        },
      },
    },
  });
}

describe('Eventos de uso na ficha da prática (PRA-06)', () => {
  beforeEach(() => {
    push.mockClear();
    chamar.mockReset();
    chamar.mockResolvedValue({});
    saindo = undefined;
    checkin.dia = '2026-12-24';
  });

  it('PRA-06: tocar o play registra que a prática começou', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('.play').trigger('click');
    await flushPromises();

    expect(tiposEnviados()).toEqual(['INICIADA']);
  });

  it('PRA-06: concluir leva ao feedback sem registrar a conclusão duas vezes', async () => {
    // Quem grava a conclusão é a tela de feedback, que precisa dela para o
    // feedback ter a que se prender. Gravar aqui também criaria dois eventos
    // de conclusão para uma prática só.
    const tela = montar();
    await flushPromises();

    await tela.find('.play').trigger('click');
    await flushPromises();
    await tela.find('[data-acao="concluir"]').trigger('click');
    await flushPromises();

    expect(tiposEnviados()).toEqual(['INICIADA']);
    expect(push).toHaveBeenCalledWith('/tabs/praticar/PRA-01/feedback');
  });

  it('PRA-06: sair no meio registra a interrupção com o tempo assistido', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('.play').trigger('click');
    await flushPromises();

    await saindo?.();
    await flushPromises();

    expect(tiposEnviados()).toEqual(['INICIADA', 'INTERROMPIDA']);
    const interrupcao = chamar.mock.calls.at(-1)?.[1] as { corpo: Record<string, unknown> };
    expect(interrupcao.corpo).toEqual({
      dia: '2026-12-24',
      // A hora local vai junto, pela mesma razão que o dia (CHK-02): só o
      // aparelho sabe o fuso de quem praticou. O valor é o do relógio de quem
      // roda o teste, e por isso aqui só a faixa é afirmada.
      hora: expect.any(Number),
      tipo: 'INTERROMPIDA',
      segundosAssistidos: 300,
    });
    expect(interrupcao.corpo.hora).toBeGreaterThanOrEqual(0);
    expect(interrupcao.corpo.hora).toBeLessThanOrEqual(23);
  });

  it('PRA-06: sair sem ter tocado o play não registra nada', async () => {
    montar();
    await flushPromises();

    await saindo?.();
    await flushPromises();

    expect(tiposEnviados()).toEqual([]);
  });

  it('PRA-06: ir para o feedback não conta como interrupção', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('.play').trigger('click');
    await flushPromises();
    await tela.find('[data-acao="concluir"]').trigger('click');
    await flushPromises();

    await saindo?.();
    await flushPromises();

    expect(tiposEnviados()).toEqual(['INICIADA']);
  });
});
