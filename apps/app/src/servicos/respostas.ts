import { reactive } from 'vue';
import { ETAPAS, ULTIMO_PASSO } from '@/dados/onboarding';
import { apagar, guardar, ler } from './armazenamento.js';

/**
 * Respostas dos 6 passos de perguntas. Elas são respondidas antes de existir
 * conta, então ficam guardadas no aparelho até o cadastro (aí vão para a API).
 * Se o app fechar no meio, nada se perde (ONB-08).
 */
export interface RespostasOnboarding {
  objetivoPrincipal?: string;
  objetivosSecundarios?: string[];
  experiencia?: Record<string, string>;
  constituicao?: string;
  estadoAtual?: string;
  estilos?: string[];
  temas?: string[];
  horarioPreferido?: string;
  /**
   * ONB-03 — a caixa de consentimento de saúde, marcada na tela própria.
   *
   * Mora aqui, e não em `RespostasSaude`, porque é a resposta **sobre** os
   * dados de saúde, e não um dado de saúde. `false` é uma resposta: a pessoa
   * foi perguntada e recusou, e isso é diferente de nunca ter sido perguntada
   * (`undefined`). Sem o consentimento, o motor entra em modo conservador
   * (MOT-12).
   */
  consentimentoSaude?: boolean;
  /** Passo 6 (ONB-06, COZ-01). Vazia + respondido = "não tenho alergia". */
  alergias?: string[];
  alergiasRespondido?: boolean;
  passoConcluido?: number;
}

export interface RespostasSaude {
  condicoes: string[];
}

const CHAVE = 'life.respostas';

export const respostas = reactive<{
  onboarding: RespostasOnboarding;
  saude: RespostasSaude | null;
}>({ onboarding: {}, saude: null });

export async function carregarRespostasSalvas(): Promise<void> {
  const salvas = await ler<{ onboarding: RespostasOnboarding; saude: RespostasSaude | null }>(
    CHAVE,
  );
  if (salvas) {
    respostas.onboarding = salvas.onboarding ?? {};
    respostas.saude = salvas.saude ?? null;
  }
}

/** Guarda o que foi respondido em um passo e marca até onde a pessoa chegou. */
export async function guardarPasso(
  passo: number,
  novas: Partial<RespostasOnboarding>,
): Promise<void> {
  Object.assign(respostas.onboarding, novas);
  respostas.onboarding.passoConcluido = Math.max(respostas.onboarding.passoConcluido ?? 0, passo);
  await guardar(CHAVE, { onboarding: respostas.onboarding, saude: respostas.saude });
}

/**
 * ONB-03 — registra o consentimento de saúde.
 *
 * Quem recusa fecha a etapa 3 aqui mesmo: não há condição a marcar, e deixar
 * a etapa aberta faria a retomada (ONB-08) devolver a pessoa a uma pergunta
 * que ela já respondeu com "não". Quem aceita ainda tem as condições pela
 * frente, e a etapa só fecha lá.
 */
export async function registrarConsentimentoSaude(aceitou: boolean): Promise<void> {
  respostas.onboarding.consentimentoSaude = aceitou;
  if (!aceitou) {
    respostas.saude = null;
    respostas.onboarding.passoConcluido = Math.max(respostas.onboarding.passoConcluido ?? 0, 3);
  }
  await guardar(CHAVE, { onboarding: respostas.onboarding, saude: respostas.saude });
}

/** Saúde fica separada das outras respostas, como no banco (PRIV-02). */
export async function guardarSaude(condicoes: string[]): Promise<void> {
  respostas.saude = { condicoes };
  respostas.onboarding.passoConcluido = Math.max(respostas.onboarding.passoConcluido ?? 0, 3);
  await guardar(CHAVE, { onboarding: respostas.onboarding, saude: respostas.saude });
}

/**
 * ONB-08 — a rota da etapa a retomar, ou `null` quando não há o que retomar.
 *
 * Lê do aparelho e não só da memória: o caso do requisito é justamente o app
 * ter sido fechado, e aí a memória desta sessão está vazia.
 *
 * Quem respondeu tudo recebe `null`: não sobrou etapa de onboarding, e para
 * onde essa pessoa vai (criar conta, ou direto para a Home se já tem conta) é
 * decisão de quem chama, não desta função.
 */
export async function passoEmQueParou(): Promise<string | null> {
  await carregarRespostasSalvas();

  const concluido = respostas.onboarding.passoConcluido ?? 0;
  if (concluido <= 0 || concluido >= ULTIMO_PASSO) return null;

  return ETAPAS.find((etapa) => etapa.passo === concluido + 1)?.rota ?? null;
}

/** Depois que a conta é criada, as respostas moram na API. */
export async function limparRespostas(): Promise<void> {
  respostas.onboarding = {};
  respostas.saude = null;
  await apagar(CHAVE);
}
