import { chamar } from '@/servicos/api';
import type { StatusDoConteudo } from './conteudos.js';

/** Cursos no painel (F5.1b), com o mesmo fluxo de aprovação do catálogo. */

export interface CursoNaLista {
  id: string;
  titulo: string;
  tema: string;
  nivel: number;
  aulas: number;
  status: StatusDoConteudo;
  comentarioRevisao: string | null;
  atualizadoEm: string;
  autor: { nome: string } | null;
  /** `true` quando há uma edição esperando revisão por cima do que está no ar. */
  temEdicaoPendente: boolean;
}

/**
 * Uma aula dentro da ficha.
 *
 * Sem status próprio: a aula vive e morre com o curso, como as práticas de uma
 * trilha. O `id` só existe nas que já foram gravadas.
 */
export interface AulaDaFicha {
  id?: string;
  titulo: string;
  descricao?: string;
  tipo: string;
  duracaoMin: number;
  videoProvedor?: string;
  videoId?: string;
  capaUrl?: string;
  texto?: string;
}

export interface FichaDeCurso {
  titulo: string;
  descricao?: string;
  tema: string;
  nivel: number;
  capaUrl?: string;
  professor?: string;
  aulas: AulaDaFicha[];
}

/** Os temas do Aprender (EDU-01). Mesma lista da API. */
export const TEMAS = [
  { valor: 'fisiologia', nome: 'Fisiologia' },
  { valor: 'filosofia', nome: 'Filosofia' },
  { valor: 'yoga', nome: 'Yoga' },
  { valor: 'ayurveda', nome: 'Ayurveda' },
  { valor: 'classicos', nome: 'Clássicos' },
];

/** Como a aula é entregue (EDU-02). */
export const TIPOS_DE_AULA = [
  { valor: 'video', nome: 'Vídeo' },
  { valor: 'audio', nome: 'Áudio' },
  { valor: 'texto', nome: 'Leitura' },
];

export function listarCursos(): Promise<CursoNaLista[]> {
  return chamar<CursoNaLista[]>('/painel/cursos');
}

export function buscarCurso(id: string): Promise<Record<string, unknown>> {
  return chamar<Record<string, unknown>>(`/painel/cursos/${id}`);
}

export function criarCurso(ficha: FichaDeCurso) {
  return chamar<{ id: string }>('/painel/cursos', { metodo: 'POST', corpo: ficha });
}

export function atualizarCurso(id: string, ficha: FichaDeCurso) {
  return chamar<{ id: string }>(`/painel/cursos/${id}`, { metodo: 'PUT', corpo: ficha });
}

export function enviarCursoParaRevisao(id: string) {
  return chamar(`/painel/cursos/${id}/revisao`, { metodo: 'POST' });
}

export function aprovarCurso(id: string) {
  return chamar(`/painel/cursos/${id}/aprovacao`, { metodo: 'POST' });
}

export function devolverCurso(id: string, comentario: string) {
  return chamar(`/painel/cursos/${id}/devolucao`, { metodo: 'POST', corpo: { comentario } });
}
