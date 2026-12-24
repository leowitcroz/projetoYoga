import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O cofre do token (F4.3).
 *
 * O plugin é mockado porque ele só existe de verdade no aparelho: no
 * navegador do teste não há Keychain nem EncryptedSharedPreferences. O que
 * importa aqui é **por onde** o token passa, e isso dá para provar.
 */
const cofrePlugin = vi.hoisted(() => ({
  get: vi.fn<(chave: string) => Promise<string | null>>(),
  set: vi.fn<(chave: string, valor: string) => Promise<void>>(),
  remove: vi.fn<(chave: string) => Promise<boolean>>(),
}));

const preferencias = vi.hoisted(() => ({
  get: vi.fn(async () => ({ value: null })),
  set: vi.fn(async () => undefined),
  remove: vi.fn(async () => undefined),
}));

vi.mock('@aparajita/capacitor-secure-storage', () => ({ SecureStorage: cofrePlugin }));
vi.mock('@capacitor/preferences', () => ({ Preferences: preferencias }));

import { apagarTokens, guardarTokens, lerTokens } from './cofre.js';

describe('Cofre do token', () => {
  beforeEach(() => {
    cofrePlugin.get.mockReset();
    cofrePlugin.set.mockReset();
    cofrePlugin.remove.mockReset();
    preferencias.set.mockClear();
  });

  const tokens = { accessToken: 'jwt-de-teste', refreshToken: 'refresh-de-teste' };

  it('F4.3: guarda e lê os tokens pelo cofre, não pelo Preferences', async () => {
    // O Preferences no Android é SharedPreferences sem criptografia: o token
    // ficaria em texto claro, legível por qualquer app com acesso ao arquivo.
    cofrePlugin.set.mockResolvedValue(undefined);
    cofrePlugin.get.mockResolvedValue(JSON.stringify(tokens));

    await guardarTokens(tokens);

    expect(cofrePlugin.set).toHaveBeenCalledWith(expect.any(String), JSON.stringify(tokens));
    expect(preferencias.set).not.toHaveBeenCalled();
    await expect(lerTokens()).resolves.toEqual(tokens);
  });

  it('F4.3: o refresh token também fica no cofre', async () => {
    // Ele vale mais tempo que o access token: deixá-lo no armazenamento comum
    // anularia metade do ganho de mover o outro.
    cofrePlugin.set.mockResolvedValue(undefined);

    await guardarTokens(tokens);

    const gravado = cofrePlugin.set.mock.calls[0]?.[1] ?? '';
    expect(gravado).toContain('refresh-de-teste');
  });

  it('F4.3: devolve null quando não há token', async () => {
    cofrePlugin.get.mockResolvedValue(null);

    await expect(lerTokens()).resolves.toBeNull();
  });

  it('F4.3: devolve null quando o cofre recusa a leitura', async () => {
    // Token de uma versão antiga do app, ou cofre que o sistema invalidou
    // depois de uma troca de senha do aparelho. A pessoa precisa cair na tela
    // de login, não num app em branco.
    cofrePlugin.get.mockRejectedValue(new Error('data is corrupted'));

    await expect(lerTokens()).resolves.toBeNull();
  });

  it('F4.3: devolve null quando o que está guardado não é um par de tokens', async () => {
    cofrePlugin.get.mockResolvedValue('isto-nao-e-json');

    await expect(lerTokens()).resolves.toBeNull();
  });

  it('F4.3: apagar não explode quando não havia nada', async () => {
    cofrePlugin.remove.mockRejectedValue(new Error('not found'));

    await expect(apagarTokens()).resolves.toBeUndefined();
  });
});
