import { chamar } from '@/servicos/api';
import type { StatusDoConteudo } from './conteudos.js';

/** Receitas no painel (ADM-07), com o mesmo fluxo de aprovação do catálogo. */

export interface ReceitaNaLista {
  id: string;
  titulo: string;
  subtitulo: string | null;
  tempoMin: number;
  dificuldade: string;
  destaqueHoje: boolean;
  status: StatusDoConteudo;
  comentarioRevisao: string | null;
  atualizadoEm: string;
  autor: { nome: string } | null;
  categoria: { id: string; nome: string; slug: string } | null;
  /** `true` quando há uma edição esperando revisão por cima do que está no ar. */
  temEdicaoPendente: boolean;
}

export interface FichaDeReceita {
  titulo: string;
  subtitulo?: string;
  imagemUrl?: string;
  tempoMin: number;
  dificuldade: string;
  destaqueTag?: string;
  categoriaId: string;
  ingredientes: string[];
  preparo: string[];
  nutricao?: string;
  ayurveda?: string;
  alergenos: string[];
  destaqueHoje?: boolean;
  objetivoIds: string[];
}

export const DIFICULDADES = [
  { valor: 'facil', nome: 'Fácil' },
  { valor: 'medio', nome: 'Média' },
  { valor: 'dificil', nome: 'Difícil' },
];

/**
 * Os alérgenos que uma receita pode declarar (COZ-01).
 *
 * Mesma lista da API: é ela que faz a receita com trigo sumir de quem marcou
 * glúten. Mudar de um lado só quebraria o filtro em silêncio.
 */
export const ALERGENOS = [
  { valor: 'gluten', nome: 'Glúten' },
  { valor: 'lactose', nome: 'Lactose' },
  { valor: 'oleaginosas', nome: 'Oleaginosas' },
  { valor: 'amendoim', nome: 'Amendoim' },
  { valor: 'soja', nome: 'Soja' },
  { valor: 'ovo', nome: 'Ovo' },
  { valor: 'frutos-do-mar', nome: 'Frutos do mar' },
  { valor: 'gergelim', nome: 'Gergelim' },
  { valor: 'mel', nome: 'Mel' },
];

export function listarReceitas(): Promise<ReceitaNaLista[]> {
  return chamar<ReceitaNaLista[]>('/painel/receitas');
}

export function buscarReceita(id: string): Promise<Record<string, unknown>> {
  return chamar<Record<string, unknown>>(`/painel/receitas/${id}`);
}

export function criarReceita(ficha: FichaDeReceita) {
  return chamar<{ id: string }>('/painel/receitas', { metodo: 'POST', corpo: ficha });
}

export function atualizarReceita(id: string, ficha: FichaDeReceita) {
  return chamar<{ id: string }>(`/painel/receitas/${id}`, { metodo: 'PUT', corpo: ficha });
}

export function enviarReceitaParaRevisao(id: string) {
  return chamar(`/painel/receitas/${id}/revisao`, { metodo: 'POST' });
}

export function aprovarReceita(id: string) {
  return chamar(`/painel/receitas/${id}/aprovacao`, { metodo: 'POST' });
}

export function devolverReceita(id: string, comentario: string) {
  return chamar(`/painel/receitas/${id}/devolucao`, { metodo: 'POST', corpo: { comentario } });
}
