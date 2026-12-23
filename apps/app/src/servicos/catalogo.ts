import { chamar } from './api.js';
import type { ProgressoDoVideo } from './aprender.js';

/**
 * A biblioteca de aulas.
 *
 * Diferente da recomendação: aqui a pessoa escolhe sozinha e vê tudo o que
 * está aprovado, inclusive o que o motor não sugeriu hoje (SEG-R02).
 */

export interface AulaDaLista {
  id: string;
  titulo: string;
  modalidade: string;
  duracaoMin: number;
  nivelTecnico: number;
  demandaFisica: number;
  capaUrl?: string | null;
  professor?: string | null;
  /** Já tem vídeo publicado pelo professor? */
  temVideo?: boolean;
  objetivos: Record<string, number>;
}

/** Um bloco da prática, como o professor descreveu na ficha (PRA-07). */
export interface BlocoDaPratica {
  tipo: string;
  minutos: number;
}

export interface Aula extends AulaDaLista {
  area: string;
  /** Vazio quando o professor ainda não descreveu a estrutura. */
  estrutura?: BlocoDaPratica[] | null;
  trilha?: { nome: string } | null;
  videoProvedor?: string | null;
  videoId?: string | null;
  trilhaId?: string | null;
  ordemTrilha?: number | null;
  progresso?: ProgressoDoVideo | null;
}

export interface FiltrosDoCatalogo {
  modalidade?: string;
  area?: string;
  duracaoMax?: number;
  objetivo?: string;
  busca?: string;
}

/** O que a biblioteca tem, para a tela não oferecer porta vazia (PRA-01). */
export interface Biblioteca {
  total: number;
  areas: Record<string, number>;
  objetivos: Record<string, number>;
}

export interface ParaVoce {
  /** O objetivo que a pessoa declarou no cadastro. Nulo = perfil sem resposta. */
  objetivo: string | null;
  aulas: AulaDaLista[];
}

export function listarAulas(filtros: FiltrosDoCatalogo = {}): Promise<AulaDaLista[]> {
  const parametros = new URLSearchParams();
  if (filtros.modalidade) parametros.set('modalidade', filtros.modalidade);
  if (filtros.duracaoMax) parametros.set('duracaoMax', String(filtros.duracaoMax));
  if (filtros.area) parametros.set('area', filtros.area);
  if (filtros.objetivo) parametros.set('objetivo', filtros.objetivo);
  if (filtros.busca) parametros.set('busca', filtros.busca);

  const busca = parametros.toString();
  return chamar<AulaDaLista[]>(`/catalogo${busca ? `?${busca}` : ''}`);
}

export function buscarBiblioteca(): Promise<Biblioteca> {
  return chamar<Biblioteca>('/catalogo/biblioteca');
}

export function buscarParaVoce(): Promise<ParaVoce> {
  return chamar<ParaVoce>('/catalogo/para-voce');
}

export function listarModalidades(): Promise<string[]> {
  return chamar<string[]>('/catalogo/modalidades');
}

export function buscarAula(id: string): Promise<Aula> {
  return chamar<Aula>(`/catalogo/${encodeURIComponent(id)}`);
}

/**
 * Onde a pessoa parou no vídeo da prática (PRA-03).
 *
 * Chegar ao fim aqui não marca prática concluída: isso grava um evento que
 * alimenta o motor de recomendação, e vem junto do feedback pós-prática que
 * o PRA-05 pede (F4.13).
 */
export function salvarProgressoDaPratica(id: string, segundos: number, duracao: number) {
  return chamar<{ progresso: ProgressoDoVideo }>(
    `/catalogo/${encodeURIComponent(id)}/progresso`,
    { metodo: 'PATCH', corpo: { segundos, duracao: Math.floor(duracao) } },
  );
}

/** Nomes que aparecem na tela, no lugar dos códigos do banco. */
export const NOME_DA_MODALIDADE: Record<string, string> = {
  hatha: 'Hatha',
  vinyasa: 'Vinyasa',
  ashtanga: 'Ashtanga',
  restaurativo: 'Restaurativo',
  yin: 'Yin Yoga',
  nidra: 'Yoga Nidra',
  pranayama: 'Pranáyama',
  meditacao: 'Meditação',
  mobilidade: 'Mobilidade',
};

export const NOME_DO_OBJETIVO: Record<string, string> = {
  mobilidade: 'Mobilidade',
  flexibilidade: 'Flexibilidade',
  forca: 'Força',
  estresse: 'Reduzir estresse',
  sono: 'Dormir melhor',
  respiracao: 'Respiração',
  meditacao: 'Meditação',
  disposicao: 'Disposição',
  ayurveda: 'Ayurveda',
  filosofia: 'Filosofia',
  pratica: 'Aprofundar a prática',
  formacao: 'Formação',
};

/**
 * As seis áreas da biblioteca, na ordem do PRA-01.
 *
 * Esta lista é fixa: ela é o vocabulário do Yoga, não o retrato do catálogo
 * de hoje. Quantas aulas cada uma tem vem da API, e a tela usa isso para
 * marcar as que ainda estão vazias em vez de levar a pessoa a uma lista sem
 * nada.
 */
export const AREAS_DA_BIBLIOTECA = [
  { valor: 'asanas', nome: 'Āsanas' },
  { valor: 'pranayama', nome: 'Prāṇāyāma' },
  { valor: 'meditacao', nome: 'Meditação' },
  { valor: 'nidra', nome: 'Yoga Nidra' },
  { valor: 'relaxamento', nome: 'Relaxamento' },
  { valor: 'kriyas', nome: 'Kriyās' },
];

/** 1 a 5 vira uma palavra que a pessoa entende. */
export function nomeDoNivel(nivel: number): string {
  if (nivel <= 1) return 'Introdutório';
  if (nivel === 2) return 'Básico';
  if (nivel === 3) return 'Intermediário';
  if (nivel === 4) return 'Avançado';
  return 'Especializado';
}

export function nomeDaIntensidade(demanda: number): string {
  if (demanda <= 1) return 'Muito suave';
  if (demanda === 2) return 'Suave';
  if (demanda === 3) return 'Moderada';
  if (demanda === 4) return 'Intensa';
  return 'Muito intensa';
}
