import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A sessão em dois lugares (F4.3).
 *
 * Quem é a pessoa fica no `Preferences`; o token, no cofre do sistema. O que
 * esta suíte cobre é a **transição**: até o F4.3, `salvarSessao` gravava a
 * sessão inteira — os dois tokens junto — sob `life.sessao` no `Preferences`,
 * que no Android é SharedPreferences sem criptografia. Quem atualiza o app
 * tem esse registro no aparelho, e ele precisa sair de lá.
 */
const cofrePlugin = vi.hoisted(() => ({
  get: vi.fn<(chave: string) => Promise<string | null>>(async () => null),
  set: vi.fn<(chave: string, valor: string) => Promise<void>>(async () => undefined),
  remove: vi.fn<(chave: string) => Promise<boolean>>(async () => true),
}));

vi.mock('@aparajita/capacitor-secure-storage', () => ({ SecureStorage: cofrePlugin }));

import { carregarSessaoSalva, sessao, sessaoCarregada } from './sessao.js';
import { ler } from './armazenamento.js';

const CHAVE_PREFS = 'CapacitorStorage.life.sessao';

const USUARIO = { id: 'u1', nome: 'Leonardo Teste', email: 'leo@life.local' };

describe('Sessão guardada no aparelho', () => {
  beforeEach(() => {
    localStorage.clear();
    cofrePlugin.get.mockReset();
    cofrePlugin.set.mockReset();
    cofrePlugin.remove.mockReset();
    cofrePlugin.get.mockResolvedValue(null);
    cofrePlugin.set.mockResolvedValue(undefined);
    cofrePlugin.remove.mockResolvedValue(true);
    sessao.value = null;
    sessaoCarregada.value = false;
  });

  it('F4.3: a sessão antiga, com tokens no armazenamento comum, é migrada para o cofre', async () => {
    // Exatamente o que o app gravava antes do F4.3.
    localStorage.setItem(
      CHAVE_PREFS,
      JSON.stringify({
        accessToken: 'jwt-antigo',
        refreshToken: 'refresh-antigo',
        expiraEm: Date.now() + 60_000,
        usuario: USUARIO,
      }),
    );

    const carregada = await carregarSessaoSalva();

    // A pessoa continua logada: derrubá-la por causa de uma mudança nossa de
    // armazenamento seria cobrar dela o nosso conserto.
    expect(carregada?.accessToken).toBe('jwt-antigo');
    expect(carregada?.usuario.id).toBe('u1');

    // Os tokens foram para o cofre...
    expect(cofrePlugin.set).toHaveBeenCalled();
    const guardado = cofrePlugin.set.mock.calls[0]?.[1] ?? '';
    expect(guardado).toContain('jwt-antigo');

    // ...e saíram do armazenamento comum.
    const sobrou = await ler<Record<string, unknown>>('life.sessao');
    expect(sobrou).not.toBeNull();
    expect(sobrou?.accessToken).toBeUndefined();
    expect(sobrou?.refreshToken).toBeUndefined();
    expect(localStorage.getItem(CHAVE_PREFS)).not.toContain('jwt-antigo');
  });

  it('F4.3: sem token no cofre e sem token antigo, ninguém entra', async () => {
    localStorage.setItem(
      CHAVE_PREFS,
      JSON.stringify({ expiraEm: Date.now() + 60_000, usuario: USUARIO }),
    );

    expect(await carregarSessaoSalva()).toBeNull();
    expect(cofrePlugin.set).not.toHaveBeenCalled();
  });

  it('F4.3: com o token já no cofre, nada é migrado', async () => {
    localStorage.setItem(
      CHAVE_PREFS,
      JSON.stringify({ expiraEm: Date.now() + 60_000, usuario: USUARIO }),
    );
    cofrePlugin.get.mockResolvedValue(
      JSON.stringify({ accessToken: 'jwt-do-cofre', refreshToken: 'refresh-do-cofre' }),
    );

    const carregada = await carregarSessaoSalva();

    expect(carregada?.accessToken).toBe('jwt-do-cofre');
    expect(cofrePlugin.set).not.toHaveBeenCalled();
  });
});
