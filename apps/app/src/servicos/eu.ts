import type { MeuProgresso } from '@life/shared';
import { chamar } from './api.js';
import { diaDeHoje } from './aprender.js';

/** A área "Eu" pelo lado do aluno (EU-01 a EU-06). */

/**
 * O progresso do dia de quem pede.
 *
 * O dia vai junto porque a ofensiva é contada do dia do aparelho (CHK-02):
 * quem pratica às 23h em Manaus não pode perder o dia por causa do fuso do
 * servidor.
 */
export function buscarProgresso(dia = diaDeHoje()): Promise<MeuProgresso> {
  return chamar<MeuProgresso>(`/eu/progresso?dia=${dia}`);
}

/**
 * O tempo praticado, como se diz em voz alta.
 *
 * Até duas horas, minutos: "90 min" é mais fácil de situar do que "1 h 30"
 * para quem está começando. Daí para cima, horas — "600 min" não diz nada.
 */
export function textoDoTempo(minutos: number): string {
  if (minutos < 120) return `${minutos} min`;

  const horas = Math.floor(minutos / 60);
  const resto = String(minutos % 60).padStart(2, '0');
  return `${horas} h ${resto}`;
}
