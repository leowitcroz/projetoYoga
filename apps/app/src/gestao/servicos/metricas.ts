import { chamar } from '@/servicos/api';

/**
 * As oito métricas da seção 1 do plano (ADM-09).
 *
 * Nada aqui identifica aluno nem traz dado de saúde: são contagens. Quem faz
 * o recorte por autor é a API, a partir do papel de quem pede — o painel não
 * manda, e nem poderia.
 */
export interface Metricas {
  janelaDias: number;
  /** Falso: o recorte tem menos de 5 alunos e tudo vem zerado. */
  agregacaoSuficiente: boolean;
  taxaDeConclusao: { concluidas: number; iniciadas: number };
  trocaDeRecomendacao: { trocadas: number; recomendadas: number };
  conclusaoPorDuracao: { faixa: string; concluidas: number }[];
  retornoSemanal: { semana: string; alunos: number }[];
  avancoEmTrilhas: { trilhaId: string; titulo: string; alunosQueAvancaram: number }[];
  feedbackDeIntensidade: { leveDemais: number; naMedida: number; pesadaDemais: number };
  usoPorHorario: { faixa: 'manha' | 'tarde' | 'noite'; praticas: number }[];
  consumoCruzado: { praticou: number; tambemAprendeu: number; tambemCozinhou: number };
}

/** A pergunta que cada métrica responde, da seção 1 do plano. */
export const PERGUNTAS: Record<string, string> = {
  taxaDeConclusao: 'As recomendações cabem na rotina?',
  trocaDeRecomendacao: 'O motor está entendendo estado e preferência?',
  conclusaoPorDuracao: 'Qual duração funciona para cada perfil?',
  retornoSemanal: 'O LIFE cria continuidade?',
  avancoEmTrilhas: 'O aprendizado mantém progressão?',
  feedbackDeIntensidade: 'A demanda das práticas está adequada?',
  usoPorHorario: 'A rotina real difere da declarada?',
  consumoCruzado: 'Prática leva a Aprender, Ayurveda e Cozinha?',
};

export const PERIODOS: Record<string, string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
};

export function buscarMetricas(): Promise<Metricas> {
  return chamar<Metricas>('/painel/metricas');
}
