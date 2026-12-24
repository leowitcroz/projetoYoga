import { chamar } from './api.js';

/** Os pesos e parâmetros do motor (ADM-08). Só admin. */

export interface PesosDoRanking {
  estado: number;
  objetivoPrincipal: number;
  objetivosSecundarios: number;
  perfil: number;
  ayurveda: number;
  preferencias: number;
  historico: number;
}

export interface PesosDaCozinha {
  objetivo: number;
  digestao: number;
  ayurveda: number;
  horario: number;
}

export interface ConfigDoMotor {
  versao: string;
  pesos: PesosDoRanking;
  modificadores: {
    continuidade: number;
    repeticaoOntem: number;
    repeticaoTresDias: number;
    fatiaDeDescoberta: number;
  };
  tempo: { tolerancia: number; aberturaAPartirDe: number; penalidadeMaxima: number };
  aprender: { bonusTrilha: number };
  ayurveda: { sinaisParaConfiar: number };
  cozinha: { pesos: PesosDaCozinha };
  jornada: { sessoesPadrao: number; janelaDeRevisaoDias: number };
  demandaMaximaConservadora: number;
  diasParaPersistencia: number;
}

export interface VersaoDoMotor {
  versao: string;
  baseadaEm: string | null;
  vigente: boolean;
  criadoEm: string;
  autor: { nome: string } | null;
}

/** O que o editor manda: só o que mudou. */
export type MudancasDoMotor = Partial<Omit<ConfigDoMotor, 'versao'>>;

/** Os dois grupos que precisam somar 100, com o nome que aparece na tela. */
export const GRUPOS_DE_PESO = [
  {
    chave: 'pesos' as const,
    titulo: 'Ranking da prática do dia',
    ajuda: 'Aba 05 da Matriz. É o que decide qual prática aparece na Home.',
    campos: [
      { chave: 'estado' as const, nome: 'Estado do dia' },
      { chave: 'objetivoPrincipal' as const, nome: 'Objetivo principal' },
      { chave: 'objetivosSecundarios' as const, nome: 'Objetivos secundários' },
      { chave: 'perfil' as const, nome: 'Perfil' },
      { chave: 'ayurveda' as const, nome: 'Ayurveda' },
      { chave: 'preferencias' as const, nome: 'Preferências' },
      { chave: 'historico' as const, nome: 'Histórico' },
    ],
  },
  {
    chave: 'cozinha' as const,
    titulo: 'Receita do dia',
    ajuda: 'Etapa 9 da aba 08. É o que decide a receita de "Para você hoje".',
    campos: [
      { chave: 'objetivo' as const, nome: 'Objetivo' },
      { chave: 'digestao' as const, nome: 'Digestão' },
      { chave: 'ayurveda' as const, nome: 'Ayurveda' },
      { chave: 'horario' as const, nome: 'Horário' },
    ],
  },
];

export function somar(pesos: Record<string, number>): number {
  return Object.values(pesos).reduce((total, peso) => total + (Number(peso) || 0), 0);
}

export function configVigente(): Promise<{ versao: string; config: ConfigDoMotor }> {
  return chamar<{ versao: string; config: ConfigDoMotor }>('/painel/motor/config');
}

export function listarVersoes(): Promise<VersaoDoMotor[]> {
  return chamar<VersaoDoMotor[]>('/painel/motor/config/versoes');
}

export function salvarConfig(mudancas: MudancasDoMotor) {
  return chamar<VersaoDoMotor>('/painel/motor/config', { metodo: 'POST', corpo: mudancas });
}

export function reverterPara(versao: string) {
  return chamar<VersaoDoMotor>(`/painel/motor/config/${versao}/reverter`, { metodo: 'POST' });
}
