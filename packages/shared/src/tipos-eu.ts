/**
 * A área "Eu" (EU-01 a EU-06).
 *
 * Tipos de resposta da API, compartilhados com o app. Nada aqui é dado de
 * saúde: o progresso conta o que a pessoa fez, nunca o que ela tem (PRIV-02).
 */

import type { ObservacaoDaJornada } from './tipos-motor.js';

/** EU-01 — "Meu progresso". */
export interface MeuProgresso {
  /** Práticas concluídas, somando todas. Duas no mesmo dia contam duas. */
  praticas: number;
  /** Dias seguidos com pelo menos uma prática (a "ofensiva"). */
  diasSeguidos: number;
  minutosTotais: number;
  aulasConcluidas: number;
  receitasSalvas: number;
  /**
   * Regularidade da semana contra a meta (JOR-002).
   *
   * Contagem de dias, nunca porcentagem: a seção 9 manda evitar precisão
   * matemática falsa, e "67% da meta" é exatamente isso.
   */
  semana: { feitas: number; meta: number };
  /**
   * EU-03 — a pergunta de revisão do objetivo, quando é hora de fazê-la.
   *
   * Ausente quase sempre: a pergunta aparece a cada 30 dias, não todo dia.
   */
  revisaoDeObjetivo?: { objetivo: string };
}

/**
 * EU-02 — "Minha jornada".
 *
 * O que o motor observou no uso recente. São dados; as frases são escritas na
 * tela, onde as regras da seção 9 são conferidas por teste.
 */
export interface MinhaJornada {
  observacoes: ObservacaoDaJornada[];
}
