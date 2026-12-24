import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A tela de privacidade do aluno (EU-05).
 *
 * As três ações da LGPD num lugar só. O que estes testes guardam é o que
 * separa uma tela honesta de uma armadilha: **as duas ações destrutivas
 * pedem confirmação e dizem o efeito antes**, não depois.
 */

const push = vi.fn();
const back = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
}));

const baixar = vi.fn();
const apagarSaude = vi.fn();
const excluir = vi.fn();

vi.mock('@/servicos/privacidade', () => ({
  baixarMeusDados: () => baixar(),
  apagarDadosDeSaude: () => apagarSaude(),
}));

vi.mock('@/servicos/conta', () => ({
  excluirConta: () => excluir(),
}));

import PrivacidadePage from './PrivacidadePage.vue';

function montar() {
  return mount(PrivacidadePage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

beforeEach(() => {
  baixar.mockReset().mockResolvedValue(undefined);
  apagarSaude.mockReset().mockResolvedValue(undefined);
  excluir.mockReset().mockResolvedValue(undefined);
  push.mockReset();
});

describe('Privacidade (EU-05)', () => {
  it('as três ações estão na tela', async () => {
    const tela = montar();

    expect(tela.find('[data-acao="baixar"]').exists()).toBe(true);
    expect(tela.find('[data-acao="apagar-saude"]').exists()).toBe(true);
    expect(tela.find('[data-acao="excluir-conta"]').exists()).toBe(true);
  });

  it('baixar não pede confirmação: não destrói nada', async () => {
    const tela = montar();

    await tela.find('[data-acao="baixar"]').trigger('click');
    await flushPromises();

    expect(baixar).toHaveBeenCalled();
  });

  it('apagar saúde pede confirmação e avisa o efeito antes', async () => {
    const tela = montar();

    await tela.find('[data-acao="apagar-saude"]').trigger('click');

    // MOT-12: a recomendação fica mais conservadora. Quem apaga precisa saber
    // disso antes de apagar, não descobrir depois que a prática mudou.
    expect(tela.text()).toMatch(/mais conservadoras/i);
    expect(apagarSaude).not.toHaveBeenCalled();

    await tela.find('[data-acao="apagar-saude-mesmo"]').trigger('click');
    await flushPromises();

    expect(apagarSaude).toHaveBeenCalled();
  });

  it('apagar saúde diz que a conta continua', async () => {
    const tela = montar();

    await tela.find('[data-acao="apagar-saude"]').trigger('click');

    expect(tela.text()).toMatch(/sua conta continua|não apaga a sua conta/i);
  });

  it('excluir conta pede confirmação e diz que não dá para desfazer', async () => {
    const tela = montar();

    await tela.find('[data-acao="excluir-conta"]').trigger('click');

    expect(tela.text()).toMatch(/não dá para desfazer/i);
    expect(excluir).not.toHaveBeenCalled();

    await tela.find('[data-acao="excluir-mesmo"]').trigger('click');
    await flushPromises();

    expect(excluir).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('/');
  });

  it('cancelar não apaga nada', async () => {
    const tela = montar();

    await tela.find('[data-acao="apagar-saude"]').trigger('click');
    await tela.find('[data-acao="cancelar"]').trigger('click');

    expect(apagarSaude).not.toHaveBeenCalled();
    expect(tela.find('[data-acao="apagar-saude-mesmo"]').exists()).toBe(false);
  });

  it('PRIV-04: a política fica à mão', async () => {
    const tela = montar();

    await tela.find('[data-acao="politica"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/politica-de-privacidade');
  });
});
