import { chamar } from '@/servicos/api';

/** A fila "Aguardando revisão" do master (F3.9), com os quatro tipos. */

export type TipoNaFila = 'pratica' | 'receita' | 'orientacao' | 'curso';

export interface ItemDaFila {
  id: string;
  tipo: TipoNaFila;
  titulo: string;
  /** A linha de baixo do cartão, pronta: cada tipo descreve a si mesmo. */
  detalhe: string;
  atualizadoEm: string;
  autor: { nome: string } | null;
}

/** Como cada tipo aparece na etiqueta e para onde o "Ver ficha" leva. */
export const NA_FILA: Record<TipoNaFila, { etiqueta: string; rota: string; caminhoApi: string }> = {
  // As `rota` sao do app, nao do painel: la eram `/conteudos`, aqui sao
  // `/gestao/praticas`. Migrar sem traduzi-las daria uma fila cujos itens
  // levam a lugar nenhum (F6.5.3).
  pratica: { etiqueta: 'Prática', rota: '/gestao/praticas', caminhoApi: '/painel/conteudos' },
  receita: { etiqueta: 'Receita', rota: '/gestao/receitas', caminhoApi: '/painel/receitas' },
  orientacao: {
    etiqueta: 'Ayurveda',
    rota: '/gestao/orientacoes',
    caminhoApi: '/painel/orientacoes',
  },
  curso: { etiqueta: 'Curso', rota: '/gestao/cursos', caminhoApi: '/painel/cursos' },
};

export function listarFila(): Promise<ItemDaFila[]> {
  return chamar<ItemDaFila[]>('/painel/fila');
}

export function aprovarDaFila(item: ItemDaFila) {
  return chamar(`${NA_FILA[item.tipo].caminhoApi}/${item.id}/aprovacao`, { metodo: 'POST' });
}

export function devolverDaFila(item: ItemDaFila, comentario: string) {
  return chamar(`${NA_FILA[item.tipo].caminhoApi}/${item.id}/devolucao`, {
    metodo: 'POST',
    corpo: { comentario },
  });
}
