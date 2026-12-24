import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * "Editar perfil" (EU-04) — editar tudo do onboarding.
 *
 * Até aqui a tela editava só alergias, e a aba Eu avisava que "rever as
 * respostas do cadastro chega nas próximas fases". Esta é a fase.
 *
 * A regra que os testes guardam: **saúde não aparece aqui** (PRIV-02). O
 * bloco existe, mas leva para a etapa própria e mostra a contagem, nunca a
 * lista — "Editar perfil" é tela que se abre em qualquer lugar.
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

import EditarPerfilPage from './EditarPerfilPage.vue';

interface Perfil {
  objetivoPrincipal?: string | null;
  objetivosSecundarios?: string[];
  experiencia?: Record<string, string>;
  constituicao?: string | null;
  estadoAtual?: string | null;
  estilos?: string[];
  temas?: string[];
  horarioPreferido?: string | null;
  frequenciaDesejada?: number | null;
  alergias?: string[];
}

/** O que foi para a API no último PUT /onboarding. */
function enviado(): Record<string, unknown> {
  const chamada = [...chamar.mock.calls]
    .reverse()
    .find(([caminho]) => String(caminho) === '/onboarding');
  return (chamada?.[1] as { corpo: Record<string, unknown> })?.corpo ?? {};
}

async function montar(perfil: Perfil = {}, condicoes: string[] = []) {
  chamar.mockImplementation((caminho: string) => {
    if (String(caminho) === '/onboarding') {
      return Promise.resolve({
        objetivosSecundarios: [],
        experiencia: {},
        estilos: [],
        temas: [],
        alergias: [],
        passoConcluido: 6,
        ...perfil,
      });
    }
    if (String(caminho) === '/onboarding/saude') return Promise.resolve({ condicoes });
    return Promise.resolve({});
  });

  const tela = mount(EditarPerfilPage, {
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

describe('Editar perfil (EU-04)', () => {
  it('abre com o que está salvo', async () => {
    const tela = await montar({
      objetivoPrincipal: 'sono',
      objetivosSecundarios: ['forca'],
      estilos: ['Hatha'],
      horarioPreferido: 'manha',
    });

    expect(tela.find('[data-bloco="objetivos"] [data-objetivo="sono"]').classes()).toContain(
      'marcado',
    );
    expect(tela.find('[data-bloco="preferencias"] [data-estilo="Hatha"]').classes()).toContain(
      'marcado',
    );
    expect(tela.find('[data-bloco="preferencias"] [data-horario="manha"]').classes()).toContain(
      'marcado',
    );
  });

  it('ONB-01: trocar o objetivo principal salva o novo', async () => {
    const tela = await montar({ objetivoPrincipal: 'sono', objetivosSecundarios: [] });

    await tela.find('[data-bloco="objetivos"] [data-objetivo="sono"]').trigger('click');
    await tela.find('[data-bloco="objetivos"] [data-objetivo="estresse"]').trigger('click');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(enviado().objetivoPrincipal).toBe('estresse');
  });

  it('ONB-02: a experiência é por área', async () => {
    const tela = await montar({ experiencia: { asanas: 'basico' } });

    await tela
      .find('[data-bloco="experiencia"] [data-area="pranayama"] [data-nivel="regular"]')
      .trigger('click');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(enviado().experiencia).toMatchObject({ asanas: 'basico', pranayama: 'regular' });
  });

  it('JOR-002: a meta semanal entra junto', async () => {
    const tela = await montar({ frequenciaDesejada: 3 });

    await tela.find('[data-bloco="meta"] [data-meta="5"]').trigger('click');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(enviado().frequenciaDesejada).toBe(5);
  });

  it('PRIV-02: o bloco de saúde leva para a etapa e não mostra as condições', async () => {
    const tela = await montar({}, ['ansiedade', 'hipertensao']);

    expect(tela.text()).not.toContain('ansiedade');
    expect(tela.find('[data-bloco="saude"]').text()).toContain('2 condições');

    await tela.find('[data-bloco="saude"] [data-acao="editar-saude"]').trigger('click');
    expect(push).toHaveBeenCalledWith('/onboarding/saude?editar=1');
  });

  it('as alergias continuam editáveis aqui', async () => {
    const tela = await montar({ alergias: ['gluten'] });

    expect(tela.find('[data-bloco="alergias"]').exists()).toBe(true);
  });

  it('salvar avisa que salvou', async () => {
    const tela = await montar({ objetivoPrincipal: 'sono' });

    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(tela.text()).toMatch(/salv/i);
  });
});
