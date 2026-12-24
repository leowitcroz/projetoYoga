import { SecureStorage } from '@aparajita/capacitor-secure-storage';

/**
 * Os tokens de sessão, em armazenamento seguro (F4.3).
 *
 * Separado do `armazenamento.ts` de propósito. Os dois guardam coisas no
 * aparelho, mas em lugares diferentes, e a diferença importa: o `Preferences`
 * no Android é SharedPreferences **sem criptografia**, e um token ali fica em
 * texto claro. Aqui é Keychain no iOS e EncryptedSharedPreferences no
 * Android.
 *
 * Os **dois** tokens moram aqui. O refresh vale mais tempo que o access —
 * deixá-lo no armazenamento comum anularia metade do ganho de mover o outro.
 * Check-in do dia, progresso de vídeo e o resto continuam no `Preferences`,
 * que é o lugar certo para dado que não é segredo, e que não paga o custo do
 * cofre a cada leitura.
 */
const CHAVE = 'life.tokens';

export interface TokensDaSessao {
  accessToken: string;
  refreshToken: string;
}

export async function guardarTokens(tokens: TokensDaSessao): Promise<void> {
  await SecureStorage.set(CHAVE, JSON.stringify(tokens));
}

/**
 * Os tokens, ou `null`.
 *
 * O cofre levanta erro em mais casos que o `Preferences`: dado corrompido,
 * cofre invalidado depois de o dono trocar a senha do aparelho, versão antiga
 * do app. Nenhum deles é motivo para a tela não abrir — todos querem dizer a
 * mesma coisa para quem está usando, que é "entre de novo".
 */
export async function lerTokens(): Promise<TokensDaSessao | null> {
  try {
    const guardado = await SecureStorage.get(CHAVE);
    if (typeof guardado !== 'string') return null;

    const lido = JSON.parse(guardado) as Partial<TokensDaSessao>;
    if (typeof lido.accessToken !== 'string' || typeof lido.refreshToken !== 'string') {
      return null;
    }

    return { accessToken: lido.accessToken, refreshToken: lido.refreshToken };
  } catch {
    return null;
  }
}

export async function apagarTokens(): Promise<void> {
  try {
    await SecureStorage.remove(CHAVE);
  } catch {
    // Sair da conta não pode falhar porque não havia o que apagar.
  }
}
