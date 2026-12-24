import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Os lembretes de prática (NOT-01).
 *
 * O plugin é mockado porque notificação local só existe no aparelho: no
 * navegador do teste não há AlarmManager nem central de notificações. O que
 * dá para provar aqui é **o que** o app pede ao sistema — e quando pede.
 */
const plugin = vi.hoisted(() => ({
  requestPermissions: vi.fn<() => Promise<{ display: string }>>(),
  schedule: vi.fn<(opcoes: { notifications: unknown[] }) => Promise<void>>(),
  cancel: vi.fn<(opcoes: { notifications: { id: number }[] }) => Promise<void>>(),
}));

vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }));

import { agendarLembretes, cancelarLembretes, lembretesSugeridos } from './lembretes.js';

interface Agendado {
  id: number;
  title: string;
  body: string;
  schedule: { on: { weekday: number; hour: number; minute: number } };
}

function agendados(chamada = 0): Agendado[] {
  return plugin.schedule.mock.calls[chamada]![0].notifications as Agendado[];
}

describe('Lembretes de prática (NOT-01)', () => {
  beforeEach(() => {
    plugin.requestPermissions.mockReset();
    plugin.schedule.mockReset();
    plugin.cancel.mockReset();
    plugin.schedule.mockResolvedValue(undefined);
    plugin.cancel.mockResolvedValue(undefined);
  });

  it('NOT-01: só pede permissão quando a pessoa ativa', async () => {
    await agendarLembretes({ ativo: false, hora: '07:00', dias: [1, 3, 5] });

    expect(plugin.requestPermissions).not.toHaveBeenCalled();
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('NOT-01: agenda um por dia da meta, no horário escolhido', async () => {
    plugin.requestPermissions.mockResolvedValue({ display: 'granted' });

    await agendarLembretes({ ativo: true, hora: '07:00', dias: [1, 3, 5] });

    expect(agendados()).toHaveLength(3);
    expect(agendados()[0]!.schedule).toMatchObject({ on: { weekday: 2, hour: 7, minute: 0 } });
  });

  it('NOT-01: o domingo do app é o primeiro dia da semana do sistema', async () => {
    // O `weekday` do plugin é 1 = domingo; os dias do app são 1 = segunda.
    plugin.requestPermissions.mockResolvedValue({ display: 'granted' });

    await agendarLembretes({ ativo: true, hora: '20:30', dias: [7] });

    expect(agendados()[0]!.schedule).toMatchObject({ on: { weekday: 1, hour: 20, minute: 30 } });
  });

  it('seção 9: o lembrete convida, e não cobra', async () => {
    plugin.requestPermissions.mockResolvedValue({ display: 'granted' });

    await agendarLembretes({ ativo: true, hora: '07:00', dias: [1] });

    const texto = `${agendados()[0]!.title} ${agendados()[0]!.body}`;
    expect(texto).toContain('Seu momento de prática');
    expect(texto).not.toMatch(/faltou|perdeu|atrasad|precisa/i);
  });

  it('Review Focus 3: trocar o horário não deixa o antigo tocando', async () => {
    plugin.requestPermissions.mockResolvedValue({ display: 'granted' });

    await agendarLembretes({ ativo: true, hora: '07:00', dias: [1] });
    await agendarLembretes({ ativo: true, hora: '20:00', dias: [1] });

    expect(plugin.cancel).toHaveBeenCalledTimes(2);
    expect(agendados(1)[0]!.schedule).toMatchObject({ on: { hour: 20 } });
  });

  it('Review Focus 3: permissão negada não deixa o botão ligado', async () => {
    plugin.requestPermissions.mockResolvedValue({ display: 'denied' });

    expect(await agendarLembretes({ ativo: true, hora: '07:00', dias: [1] })).toBe('sem-permissao');
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('desativar cancela tudo', async () => {
    await cancelarLembretes();

    expect(plugin.cancel).toHaveBeenCalledTimes(1);
    // Os sete dias, e não só os que estavam marcados: quem desliga não deve
    // ouvir o lembrete de uma semana que mudou antes de desligar.
    expect(plugin.cancel.mock.calls[0]![0].notifications).toHaveLength(7);
  });

  it('EU-06: a sugestão inicial vem do que a pessoa já contou no cadastro', async () => {
    expect(lembretesSugeridos({ horarioPreferido: 'noite', frequenciaDesejada: 3 })).toEqual({
      ativo: false,
      hora: '20:00',
      dias: [1, 3, 5],
    });
    expect(lembretesSugeridos({})).toEqual({ ativo: false, hora: '07:00', dias: [1, 3, 5] });
  });
});
