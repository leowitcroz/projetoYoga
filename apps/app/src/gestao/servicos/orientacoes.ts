import { chamar } from '@/servicos/api';
import type { StatusDoConteudo } from './conteudos.js';

/** Orientações ayurvédicas no painel (ADM-07). */

export interface OrientacaoNaLista {
  id: string;
  dosha: string;
  titulo: string;
  resumo: string;
  ativo: boolean;
  status: StatusDoConteudo;
  comentarioRevisao: string | null;
  atualizadoEm: string;
  autor: { nome: string } | null;
  temEdicaoPendente: boolean;
}

export interface FichaDeOrientacao {
  dosha: string;
  titulo: string;
  resumo: string;
  tradicao: string;
  fisiologia?: string;
  acoes: string[];
  imagemUrl?: string;
  ativo?: boolean;
}

/** Os mesmos slugs do perfil (ONB-05), mais `geral` para quem não tem perfil. */
export const DOSHAS = [
  { valor: 'vata', nome: 'Vata' },
  { valor: 'pitta', nome: 'Pitta' },
  { valor: 'kapha', nome: 'Kapha' },
  { valor: 'geral', nome: 'Geral (todo mundo)' },
];

export function listarOrientacoes(): Promise<OrientacaoNaLista[]> {
  return chamar<OrientacaoNaLista[]>('/painel/orientacoes');
}

export function buscarOrientacao(id: string): Promise<Record<string, unknown>> {
  return chamar<Record<string, unknown>>(`/painel/orientacoes/${id}`);
}

export function criarOrientacao(ficha: FichaDeOrientacao) {
  return chamar<{ id: string }>('/painel/orientacoes', { metodo: 'POST', corpo: ficha });
}

export function atualizarOrientacao(id: string, ficha: FichaDeOrientacao) {
  return chamar<{ id: string }>(`/painel/orientacoes/${id}`, { metodo: 'PUT', corpo: ficha });
}

export function enviarOrientacaoParaRevisao(id: string) {
  return chamar(`/painel/orientacoes/${id}/revisao`, { metodo: 'POST' });
}

export function aprovarOrientacao(id: string) {
  return chamar(`/painel/orientacoes/${id}/aprovacao`, { metodo: 'POST' });
}

export function devolverOrientacao(id: string, comentario: string) {
  return chamar(`/painel/orientacoes/${id}/devolucao`, { metodo: 'POST', corpo: { comentario } });
}
