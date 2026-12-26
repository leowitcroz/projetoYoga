import type { MeuProgresso, MinhaJornada } from '@life/shared';
import { chamar } from './api.js';
import type { Lembretes } from './lembretes.js';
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
 * O que o uso recente mostra (EU-02).
 *
 * O dia vai junto pelo mesmo motivo do progresso: as janelas de observação
 * são contadas do dia de quem pratica, não do fuso do servidor (CHK-02).
 */
export function buscarJornada(dia = diaDeHoje()): Promise<MinhaJornada> {
  return chamar<MinhaJornada>(`/eu/jornada?dia=${dia}`);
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

/**
 * A resposta à pergunta de revisão do objetivo (EU-03).
 *
 * `irPara` só vem quando a pessoa quer ajustar: quem mantém o objetivo fica
 * onde está, e quem quer mudar vai ao bloco de objetivos do perfil.
 */
export function registrarRevisaoDeObjetivo(manter: boolean): Promise<{ irPara?: string }> {
  return chamar<{ irPara?: string }>('/eu/objetivo/revisao', {
    metodo: 'POST',
    corpo: { manter },
  });
}

/** O perfil do onboarding inteiro, para a tela de editar (EU-04). */
export interface PerfilDoOnboarding {
  objetivoPrincipal?: string | null;
  objetivosSecundarios?: string[];
  experiencia?: Record<string, string>;
  constituicao?: string | null;
  estadoAtual?: string | null;
  estilos?: string[];
  temas?: string[];
  horarioPreferido?: string | null;
  frequenciaDesejada?: number | null;
  alergias?: string[];
  alergiasRespondido?: boolean;
  /** Lembretes de prática (NOT-01, EU-06), guardados para a troca de aparelho. */
  lembretes?: Lembretes | null;
  passoConcluido?: number;
}

export function buscarPerfilCompleto(): Promise<PerfilDoOnboarding> {
  return chamar<PerfilDoOnboarding>('/onboarding');
}

export function salvarPerfil(perfil: PerfilDoOnboarding): Promise<PerfilDoOnboarding> {
  return chamar<PerfilDoOnboarding>('/onboarding', { metodo: 'PUT', corpo: perfil });
}

/**
 * Quantas condições de saúde estão marcadas — e `null` quando não há
 * consentimento ativo.
 *
 * A diferença importa: `0` é "respondi que não tenho nenhuma", e `null` é
 * "não autorizei vocês a saber". Dizer "nenhuma condição" a quem revogou
 * seria afirmar algo sobre a saúde da pessoa que ela não nos disse.
 */
export async function contarCondicoes(): Promise<number | null> {
  try {
    const saude = await chamar<{ condicoes: string[] }>('/onboarding/saude');
    return saude.condicoes.length;
  } catch {
    return null;
  }
}

/** As condições marcadas. Sem consentimento, lista vazia e a tela não trava. */
export async function buscarCondicoes(): Promise<string[]> {
  try {
    const saude = await chamar<{ condicoes: string[] }>('/onboarding/saude');
    return saude.condicoes;
  } catch {
    return [];
  }
}

export function salvarCondicoes(condicoes: string[]): Promise<void> {
  return chamar<void>('/onboarding/saude', { metodo: 'PUT', corpo: { condicoes } });
}
