import { ref } from 'vue';
import { apagar, guardar, ler } from './armazenamento.js';
import { apagarTokens, guardarTokens, lerTokens } from './cofre.js';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  /** ALUNO, PROFESSOR, MASTER ou ADMIN. Só aluno usa este aplicativo. */
  papel?: string;
}

export interface Sessao {
  accessToken: string;
  refreshToken: string;
  expiraEm: number;
  usuario: Usuario;
}

/**
 * A sessão fica em dois lugares (F4.3): quem é a pessoa no `Preferences`, os
 * tokens no cofre. Nome, e-mail e papel não são segredo; token é.
 */
const CHAVE = 'life.sessao';

/** O que vai para o `Preferences`: a sessão sem os tokens. */
type SessaoSemTokens = Omit<Sessao, 'accessToken' | 'refreshToken'>;

/** Sessão atual. `null` = ninguém logado. */
export const sessao = ref<Sessao | null>(null);
/** Vira `true` quando já tentamos ler a sessão salva no aparelho. */
export const sessaoCarregada = ref(false);

/** Lê a sessão guardada no aparelho para que o login não seja refeito toda vez. */
export async function carregarSessaoSalva(): Promise<Sessao | null> {
  if (!sessaoCarregada.value) {
    const [guardada, tokens] = await Promise.all([ler<SessaoSemTokens>(CHAVE), lerTokens()]);

    // Metade sem a outra não serve: sem token não dá para chamar a API, e sem
    // o perfil não dá para saber de quem é o token. Nos dois casos a pessoa
    // entra de novo, que é o que o cofre devolvendo `null` já quer dizer.
    sessao.value = guardada && tokens ? { ...guardada, ...tokens } : null;
    sessaoCarregada.value = true;
  }
  return sessao.value;
}

export async function salvarSessao(nova: Sessao): Promise<void> {
  sessao.value = nova;
  sessaoCarregada.value = true;

  const { accessToken, refreshToken, ...semTokens } = nova;
  await Promise.all([guardar(CHAVE, semTokens), guardarTokens({ accessToken, refreshToken })]);
}

export async function limparSessao(): Promise<void> {
  sessao.value = null;
  sessaoCarregada.value = true;
  await Promise.all([apagar(CHAVE), apagarTokens()]);
}

export function estaLogado(): boolean {
  return sessao.value !== null;
}

/**
 * Professor, master e admin trabalham no painel, não aqui. O app de aluno
 * pergunta sobre sono, dor e humor — nada disso faz sentido para quem entra
 * para catalogar aulas.
 */
export function ehContaDeEquipe(papel?: string): boolean {
  return papel !== undefined && papel !== 'ALUNO';
}
