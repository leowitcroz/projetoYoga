import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Lembretes } from '@/servicos/lembretes';

/**
 * Configurações (EU-06) e os lembretes de prática (NOT-01).
 *
 * O que estes testes guardam: o interruptor nunca mente. Ligado quer dizer
 * "o aparelho vai avisar" — então, recusada a permissão, ele volta sozinho e
 * a tela diz onde ligar.
 */

const replace = vi.fn();
const push = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace, push }),
}));

const agendar = vi.fn<(config: Lembretes) => Promise<'agendado' | 'sem-permissao'>>();
const sincronizar =
  vi.fn<(config: Lembretes) => Promise<'agendado' | 'sem-permissao' | 'desligado'>>();

vi.mock('@/servicos/lembretes', async (original) => ({
  ...(await original<typeof import('@/servicos/lembretes')>()),
  agendarLembretes: (config: Lembretes) => agendar(config),
  sincronizarLembretes: (config: Lembretes) => sincronizar(config),
}));

const sair = vi.fn();

vi.mock('@/servicos/conta', () => ({
  sair: () => sair(),
}));

const chamar = vi.fn();

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import ConfiguracoesPage from './ConfiguracoesPage.vue';

function montar() {
  return mount(ConfiguracoesPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

/** O que o `PUT /onboarding` recebeu, se é que recebeu alguma coisa. */
function salvo(): { lembretes?: Lembretes } | undefined {
  const put = chamar.mock.calls.find(
    ([, opcoes]) => (opcoes as { metodo?: string } | undefined)?.metodo === 'PUT',
  );
  return put?.[1]?.corpo as { lembretes?: Lembretes } | undefined;
}

describe('Configurações (EU-06)', () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    sair.mockReset().mockResolvedValue(undefined);
    agendar.mockReset().mockResolvedValue('agendado');
    chamar.mockReset().mockResolvedValue({ horarioPreferido: 'noite', frequenciaDesejada: 3 });
  });

  it('EU-06: sem escolha guardada, sugere o que a pessoa contou no cadastro', async () => {
    const tela = montar();
    await flushPromises();

    expect((tela.find('[data-campo="hora"]').element as HTMLInputElement).value).toBe('20:00');
    expect(tela.find('[data-dia="3"]').classes()).toContain('marcado');
    expect(tela.find('[data-dia="2"]').classes()).not.toContain('marcado');
    // Desligado: permissão de notificação se pede, não se presume.
    expect((tela.find('[data-campo="lembretes"]').element as HTMLInputElement).checked).toBe(false);
    expect(agendar).not.toHaveBeenCalled();
  });

  it('EU-06: a escolha já guardada vence a sugestão', async () => {
    chamar.mockResolvedValue({
      horarioPreferido: 'noite',
      frequenciaDesejada: 3,
      lembretes: { ativo: true, hora: '06:30', dias: [2, 4] },
    });

    const tela = montar();
    await flushPromises();

    expect((tela.find('[data-campo="hora"]').element as HTMLInputElement).value).toBe('06:30');
    expect(tela.find('[data-dia="2"]').classes()).toContain('marcado');
    expect((tela.find('[data-campo="lembretes"]').element as HTMLInputElement).checked).toBe(true);
  });

  it('NOT-01: ligar agenda no aparelho e guarda a escolha', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-campo="lembretes"]').setValue(true);
    await flushPromises();

    expect(agendar).toHaveBeenCalledWith({ ativo: true, hora: '20:00', dias: [1, 3, 5] });
    expect(salvo()?.lembretes).toEqual({ ativo: true, hora: '20:00', dias: [1, 3, 5] });
  });

  it('NOT-01: mudar o horário com os lembretes ligados reagenda', async () => {
    chamar.mockResolvedValue({ lembretes: { ativo: true, hora: '07:00', dias: [1] } });

    const tela = montar();
    await flushPromises();

    await tela.find('[data-campo="hora"]').setValue('21:15');
    await flushPromises();

    expect(agendar).toHaveBeenCalledWith({ ativo: true, hora: '21:15', dias: [1] });
  });

  it('Review Focus 3: permissão negada devolve o interruptor ao lugar e explica', async () => {
    agendar.mockResolvedValue('sem-permissao');

    const tela = montar();
    await flushPromises();

    await tela.find('[data-campo="lembretes"]').setValue(true);
    await flushPromises();

    expect((tela.find('[data-campo="lembretes"]').element as HTMLInputElement).checked).toBe(false);
    expect(tela.text()).toContain('notificações');
    // E não grava "ligado" no perfil: seria prometer um aviso que não vem.
    expect(salvo()?.lembretes?.ativo).not.toBe(true);
  });

  it('EU-06: sair da conta volta para a entrada', async () => {
    const tela = montar();
    await flushPromises();

    await tela.find('[data-acao="sair"]').trigger('click');
    await flushPromises();

    expect(sair).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/');
  });
});

/**
 * O aparelho novo (NOT-01).
 *
 * Os lembretes viajam no perfil, mas o agendamento é local. Quem instala o
 * app no celular novo abre esta tela com o interruptor ligado e nada marcado
 * no sistema — ou abre com a permissão ainda não dada, e precisa saber disso.
 */
describe('Configurações no aparelho novo', () => {
  beforeEach(() => {
    chamar.mockReset();
    agendar.mockReset();
    sincronizar.mockReset();
    sincronizar.mockResolvedValue('agendado');
  });

  function comPerfil(lembretes: Lembretes | null) {
    chamar.mockImplementation(async () => ({ horarioPreferido: 'manha', lembretes }));
  }

  it('NOT-01: abrir a tela remarca no aparelho o que já estava escolhido', async () => {
    comPerfil({ ativo: true, hora: '20:00', dias: [2, 4] });

    const tela = montar();
    await flushPromises();

    expect(sincronizar).toHaveBeenCalledWith({ ativo: true, hora: '20:00', dias: [2, 4] });
    expect(tela.find('[data-campo="lembretes"]').attributes('checked')).toBeDefined();
  });

  it('NOT-01: sem permissão neste aparelho, a tela diz, em vez de prometer', async () => {
    comPerfil({ ativo: true, hora: '20:00', dias: [2, 4] });
    sincronizar.mockResolvedValue('sem-permissao');

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-aviso="permissao"]').exists()).toBe(true);
  });

  it('NOT-01: quem nunca escolheu nada não tem o que sincronizar', async () => {
    comPerfil(null);

    const tela = montar();
    await flushPromises();

    expect(sincronizar).not.toHaveBeenCalled();
    expect(tela.find('[data-aviso="permissao"]').exists()).toBe(false);
  });
});
