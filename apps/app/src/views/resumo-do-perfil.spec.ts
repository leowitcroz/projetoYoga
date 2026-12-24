import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Resumo do perfil antes de criar a conta (ONB-07).
 *
 * "Resumo editável": a pessoa vê o que respondeu em seis telas e pode voltar
 * a qualquer uma antes de criar a conta. Depois tudo continua alterável em Eu.
 */

const push = vi.fn();
const back = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
}));

import ResumoDoPerfilPage from './ResumoDoPerfilPage.vue';
import { guardarPasso, guardarSaude, limparRespostas } from '@/servicos/respostas';

function montar() {
  return mount(ResumoDoPerfilPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

/** Responde as seis etapas como uma pessoa que foi até o fim. */
async function responderTudo() {
  await guardarPasso(1, { objetivoPrincipal: 'estresse', objetivosSecundarios: ['sono'] });
  await guardarPasso(2, { experiencia: { asanas: 'basico', pranayama: 'nunca' } });
  await guardarPasso(4, { constituicao: 'vata', estadoAtual: 'leve' });
  await guardarPasso(5, {
    estilos: ['Hatha'],
    temas: ['Meditação'],
    horarioPreferido: 'manha',
  });
  await guardarPasso(6, { alergias: ['glúten'], alergiasRespondido: true });
}

describe('Resumo do perfil (ONB-07)', () => {
  beforeEach(async () => {
    push.mockClear();
    back.mockClear();
    localStorage.clear();
    await limparRespostas();
  });

  it('ONB-07: mostra o que foi respondido em cada etapa', async () => {
    await responderTudo();
    await guardarSaude(['ansiedade']);

    const tela = montar();
    await flushPromises();

    const texto = tela.text();
    expect(texto).toContain('Reduzir estresse');
    expect(texto).toContain('Dormir melhor');
    expect(texto).toContain('Ásanas: Básico');
    expect(texto).toContain('Vata');
    expect(texto).toContain('Leve desequilíbrio');
    expect(texto).toContain('Hatha');
    expect(texto).toContain('Manhã');
    expect(texto).toContain('glúten');
  });

  it('ONB-07: cada linha leva de volta à etapa dela', async () => {
    await responderTudo();

    const tela = montar();
    await flushPromises();

    await tela.find('[data-etapa="4"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/onboarding/ayurveda');
  });

  it('ONB-07: não mostra as condições de saúde de quem pulou', async () => {
    // Quem pulou não tem o que resumir, e inventar uma linha vazia sobre
    // saúde é pior do que não mostrar linha nenhuma.
    await responderTudo();

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-etapa="3"]').exists()).toBe(false);
  });

  it('ONB-07: PRIV-02 — a linha de saúde diz quantas, não quais', async () => {
    // O resumo é uma tela de conferência, não um prontuário aberto na mesa de
    // um café. Quem quiser ver o que marcou entra na etapa.
    await responderTudo();
    await guardarSaude(['ansiedade', 'hipertensao']);

    const tela = montar();
    await flushPromises();

    const linha = tela.find('[data-etapa="3"]');
    expect(linha.text()).toContain('2 condições');
    expect(linha.text()).not.toContain('ansiedade');
    expect(linha.text()).not.toContain('hipertensao');
  });

  it('ONB-07: quem não respondeu uma etapa vê o convite a responder', async () => {
    await guardarPasso(1, { objetivoPrincipal: 'sono', objetivosSecundarios: [] });

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-etapa="5"]').text()).toContain('Não respondido');
  });

  it('ONB-07: seguir leva à criação de conta', async () => {
    await responderTudo();

    const tela = montar();
    await flushPromises();

    await tela.find('[data-acao="continuar"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/criar-conta');
  });
});
