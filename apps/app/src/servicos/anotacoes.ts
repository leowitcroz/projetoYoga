import { chamar } from './api.js';

/**
 * "Minhas anotações" (P-06).
 *
 * A política de privacidade já publicada promete guardar "textos que você
 * escreve em Minhas anotações". Isto é o que escreve.
 */
export interface Anotacao {
  id: string;
  dia: string;
  conteudoId: string | null;
  texto: string;
  atualizadoEm?: string;
}

/** O que a tela manda: sem `id` é nota nova, com `id` é reescrita. */
export interface NovaAnotacao {
  id?: string;
  dia: string;
  conteudoId?: string;
  texto: string;
}

export function listarAnotacoes(conteudoId?: string): Promise<Anotacao[]> {
  const filtro = conteudoId ? `?conteudoId=${encodeURIComponent(conteudoId)}` : '';
  return chamar<Anotacao[]>(`/eu/anotacoes${filtro}`);
}

export function salvarAnotacao(anotacao: NovaAnotacao): Promise<Anotacao> {
  return chamar<Anotacao>('/eu/anotacoes', { metodo: 'PUT', corpo: anotacao });
}

export function apagarAnotacao(id: string): Promise<{ apagada: true }> {
  return chamar<{ apagada: true }>(`/eu/anotacoes/${id}`, { metodo: 'DELETE' });
}
