import { ref } from 'vue';
import { guardar, ler } from './armazenamento.js';

/**
 * Em que modo a pessoa da equipe está usando o app (F6.5.2).
 *
 * Só existe para quem tem papel de gestão: o aluno nunca vê esta escolha.
 * A escolha fica no aparelho porque é preferência de uso, não dado de conta
 * — trocar de aparelho não precisa levá-la junto.
 *
 * Este módulo não decide **se** a pessoa pode alternar; quem responde isso é
 * `podeAbrirGestao`, em `gestao/rotas.ts`. Aqui só se decide **para onde ir**.
 */
export type ModoDeUso = 'gestao' | 'aluno';

const CHAVE = 'life.modo';

/** Começa na gestão: quem é da equipe abre o app para trabalhar. */
export const modo = ref<ModoDeUso>('gestao');

export async function carregarModo(): Promise<void> {
  const salvo = await ler<ModoDeUso>(CHAVE);
  modo.value = salvo === 'aluno' ? 'aluno' : 'gestao';
}

export async function definirModo(valor: ModoDeUso): Promise<void> {
  modo.value = valor;
  await guardar(CHAVE, valor);
}

/**
 * Troca o modo e devolve a rota de destino.
 *
 * `fezOnboarding` é do chamador, e não lido aqui: quem sabe é a tela, que já
 * tem o perfil em mãos. Sem ele, o Modo Aluno levaria a professora a uma
 * Home sem check-in, sem perfil e sem nada a recomendar — que não é o app
 * do aluno, é um app quebrado.
 */
export async function alternarModo(opcoes: { fezOnboarding?: boolean } = {}): Promise<string> {
  const proximo: ModoDeUso = modo.value === 'gestao' ? 'aluno' : 'gestao';
  await definirModo(proximo);

  if (proximo === 'gestao') return '/gestao';
  return opcoes.fezOnboarding === false ? '/onboarding' : '/tabs/hoje';
}
