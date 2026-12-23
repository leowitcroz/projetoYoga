import { chamar } from './api.js';

/** A Cozinha pelo lado do aluno (COZ-01, COZ-02). */

export type Dificuldade = 'facil' | 'medio' | 'dificil';

export interface ReceitaDaLista {
  id: string;
  titulo: string;
  subtitulo: string | null;
  imagemUrl: string | null;
  tempoMin: number;
  dificuldade: Dificuldade;
  destaqueTag: string | null;
  categoria: string;
  /** O nome por extenso, que vem junto para a tela não ter que traduzir. */
  categoriaNome: string;
  objetivos: string[];
  alergenos: string[];
  /** Guardada em "Minhas Receitas" (COZ-03). */
  salva: boolean;
  /** O que nesta receita bate com as alergias da pessoa (COZ-01). */
  alergenosEmConflito: string[];
}

export interface ListaDeReceitas {
  /** Quantas a regra de alergia tirou da lista, para a tela poder dizer. */
  escondidas: number;
  temAlergias: boolean;
  receitas: ReceitaDaLista[];
}

export interface Receita extends ReceitaDaLista {
  ingredientes: string[];
  preparo: string[];
  /** Os dois blocos do COZ-02, que nunca se misturam. */
  nutricao: string | null;
  ayurveda: string | null;
  destaqueHoje: boolean;
}

export interface EnsinoDaLista {
  id: string;
  titulo: string;
  resumo: string;
  imagemUrl: string | null;
  tempoLeituraMin: number;
  categoria: string;
}

export interface Ensino extends EnsinoDaLista {
  conteudo: string;
}

export interface FiltrosDeReceitas {
  categoria?: string;
  objetivo?: string;
  busca?: string;
  destaque?: boolean;
  /** Mostrar também o que a pessoa não pode comer (COZ-01). */
  comAlergenos?: boolean;
}

export function listarReceitas(filtros: FiltrosDeReceitas = {}): Promise<ListaDeReceitas> {
  const parametros = new URLSearchParams();
  if (filtros.categoria) parametros.set('categoria', filtros.categoria);
  if (filtros.objetivo) parametros.set('objetivo', filtros.objetivo);
  if (filtros.busca) parametros.set('busca', filtros.busca);
  if (filtros.destaque) parametros.set('destaque', '1');
  if (filtros.comAlergenos) parametros.set('comAlergenos', '1');

  const busca = parametros.toString();
  return chamar<ListaDeReceitas>(`/cozinha/receitas${busca ? `?${busca}` : ''}`);
}

/** COZ-03: guardar e desguardar com o mesmo toque. */
export function alternarSalva(id: string): Promise<{ salva: boolean }> {
  return chamar<{ salva: boolean }>(`/cozinha/receitas/${encodeURIComponent(id)}/salvar`, {
    metodo: 'POST',
  });
}

export function listarSalvas(): Promise<ReceitaDaLista[]> {
  return chamar<ReceitaDaLista[]>('/cozinha/receitas-salvas');
}

/** Alergias e intolerâncias (ONB-06). A lista é fechada, como na API. */
export const ALERGIAS = [
  { valor: 'gluten', nome: 'Glúten' },
  { valor: 'lactose', nome: 'Lactose' },
  { valor: 'oleaginosas', nome: 'Oleaginosas / castanhas' },
  { valor: 'amendoim', nome: 'Amendoim' },
  { valor: 'soja', nome: 'Soja' },
  { valor: 'ovo', nome: 'Ovo' },
  { valor: 'frutos-do-mar', nome: 'Frutos do mar' },
  { valor: 'gergelim', nome: 'Gergelim' },
];

export const NOME_DA_ALERGIA: Record<string, string> = Object.fromEntries(
  ALERGIAS.map((item) => [item.valor, item.nome]),
);

export function salvarAlergias(alergias: string[]) {
  return chamar<{ alergias: string[] }>('/onboarding/alergias', {
    metodo: 'PUT',
    corpo: { alergias },
  });
}

export function buscarPerfil(): Promise<{ alergias?: string[]; alergiasRespondido?: boolean }> {
  return chamar('/onboarding');
}

export function buscarReceita(id: string): Promise<Receita> {
  return chamar<Receita>(`/cozinha/receitas/${encodeURIComponent(id)}`);
}

export function listarEnsinos(): Promise<EnsinoDaLista[]> {
  return chamar<EnsinoDaLista[]>('/cozinha/ensinos');
}

export function buscarEnsino(id: string): Promise<Ensino> {
  return chamar<Ensino>(`/cozinha/ensinos/${encodeURIComponent(id)}`);
}

/** Uma categoria ou objetivo de receita, como o banco os guarda (COZ-04). */
export interface TermoDaCozinha {
  id: string;
  nome: string;
  slug: string;
  icone: string | null;
}

export function listarCategorias(): Promise<TermoDaCozinha[]> {
  return chamar<TermoDaCozinha[]>('/cozinha/categorias');
}

export function listarObjetivos(): Promise<TermoDaCozinha[]> {
  return chamar<TermoDaCozinha[]>('/cozinha/objetivos');
}

/**
 * O tom de cada gaveta da Cozinha.
 *
 * Fica no app de propósito: é decisão visual, não dado. Categoria nova cai no
 * verde, que é a cor da casa — assim a equipe cria uma categoria sem precisar
 * de alguém escolhendo cor no código.
 */
const TONS: Record<string, string> = {
  'cafe-da-manha': 'creme',
  refeicoes: 'verde',
  lanches: 'rosa',
  bebidas: 'azul',
  chas: 'verde',
  doces: 'rosa',
};

export function tomDaCategoria(slug: string) {
  return TONS[slug] ?? 'verde';
}

export const NOME_DA_DIFICULDADE: Record<Dificuldade, string> = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
};
