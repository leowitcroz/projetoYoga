import { chamar } from '@/servicos/api';

/** Categorias e objetivos das receitas (COZ-04). */

export interface TermoDaCozinha {
  id: string;
  nome: string;
  slug: string;
  icone: string | null;
  ordem: number;
  ativo: boolean;
  /** Quantas receitas usam o termo: é o que impede de apagar. */
  _count: { receitas: number };
}

export interface FichaDeTermo {
  nome: string;
  icone?: string;
  ordem?: number;
  ativo?: boolean;
}

/** `categorias` ou `objetivos`. */
export type Vocabulario = 'categorias' | 'objetivos';

export function listarTermos(tipo: Vocabulario): Promise<TermoDaCozinha[]> {
  return chamar<TermoDaCozinha[]>(`/painel/cozinha/${tipo}`);
}

export function criarTermo(tipo: Vocabulario, ficha: FichaDeTermo) {
  return chamar<TermoDaCozinha>(`/painel/cozinha/${tipo}`, { metodo: 'POST', corpo: ficha });
}

/**
 * `Partial` de propósito: o `PATCH /painel/cozinha/:tipo/:id` aceita todos os
 * campos opcionais (`EdicaoDeTermoDaCozinhaDto`), e `alternarAtivo` manda só
 * `{ ativo }`. Exigir `nome` aqui deixava o cliente mais restrito que a API.
 */
export function atualizarTermo(tipo: Vocabulario, id: string, ficha: Partial<FichaDeTermo>) {
  return chamar<TermoDaCozinha>(`/painel/cozinha/${tipo}/${id}`, {
    metodo: 'PATCH',
    corpo: ficha,
  });
}

export function removerTermo(tipo: Vocabulario, id: string) {
  return chamar(`/painel/cozinha/${tipo}/${id}`, { metodo: 'DELETE' });
}

/**
 * Os ícones que o app sabe desenhar.
 *
 * A lista é fechada do lado do app (ele importa só o que usa), então o painel
 * oferece exatamente os mesmos nomes em vez de deixar digitar qualquer coisa.
 */
export const ICONES = [
  'leaf-outline',
  'cafe-outline',
  'restaurant-outline',
  'nutrition-outline',
  'water-outline',
  'ice-cream-outline',
  'flash-outline',
  'bed-outline',
  'barbell-outline',
  'shield-checkmark-outline',
  'flame-outline',
  'flower-outline',
  'heart-outline',
  'moon-outline',
  'sunny-outline',
  'time-outline',
];
