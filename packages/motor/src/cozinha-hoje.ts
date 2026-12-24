import type { ContextoUsuario, CozinhaHoje, Objetivo, ReceitaDoAcervo } from '@life/shared';
import type { EngineConfig } from './configuracao.js';
import { periodoDoDia } from './estado.js';
import { sinaisAyurvedicos } from './ayurveda-hoje.js';

/**
 * Etapa 9 da aba 08 — as receitas do dia (MOT-17).
 *
 * A aba resume a etapa como "Nutrição + digestão + Ayurveda + restrições" e
 * acrescenta, em letra miúda, a única parte que não é preferência: **alergia é
 * hard constraint**. Por isso aqui há duas operações distintas e nessa ordem —
 * primeiro um filtro que não negocia, depois um ranking que negocia tudo.
 *
 * Penalizar alergia em vez de excluir seria o erro clássico: uma receita
 * excelente em todo o resto subiria o bastante para aparecer. Ela sai antes de
 * qualquer conta.
 */

/**
 * Minúsculas, sem acento, sem espaço nas pontas.
 *
 * "Glúten" no perfil e "gluten" na receita são a mesma coisa para quem tem a
 * alergia, e comparar as duas strings cruas deixa passar. A normalização é a
 * única razão de esta função ser exportada: o acervo guarda os alérgenos já
 * normalizados, e quem alimenta o acervo precisa usar a mesma regra.
 */
export function normalizarAlergeno(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function cozinhaHoje(
  contexto: ContextoUsuario,
  receitas: ReceitaDoAcervo[],
  config: EngineConfig,
  agora: Date,
): CozinhaHoje {
  const alergias = new Set(contexto.saude.alergias.map(normalizarAlergeno));

  const permitidas = receitas.filter(
    (receita) => !receita.alergenos.some((alergeno) => alergias.has(normalizarAlergeno(alergeno))),
  );

  const ranking = permitidas
    .map((receita) => ({ receita, nota: pontuar(receita, contexto, config, agora) }))
    // Empate pelo id, para a saída não depender da ordem do acervo.
    .sort((a, b) => b.nota - a.nota || a.receita.id.localeCompare(b.receita.id));

  return {
    receitaIds: ranking.map((item) => item.receita.id),
    excluidasPorAlergia: receitas.length - permitidas.length,
  };
}

/** Soma dos quatro critérios da etapa, com os pesos de `config.cozinha.pesos`. */
function pontuar(
  receita: ReceitaDoAcervo,
  contexto: ContextoUsuario,
  config: EngineConfig,
  agora: Date,
): number {
  const { pesos } = config.cozinha;

  return (
    notaDoObjetivo(receita, contexto.perfil.objetivoPrincipal) * pesos.objetivo +
    notaDaDigestao(receita, contexto) * pesos.digestao +
    notaDoAyurveda(receita, contexto) * pesos.ayurveda +
    notaDoHorario(receita, agora) * pesos.horario
  );
}

/** Os objetivos da receita vão de 0 a 5, como os do conteúdo (aba 07). */
function notaDoObjetivo(receita: ReceitaDoAcervo, objetivo: Objetivo | undefined): number {
  if (!objetivo) return 0;
  return (receita.objetivos[objetivo] ?? 0) / 5;
}

/**
 * Digestão pesada hoje pede receita leve; digestão leve não exige nada.
 *
 * É assimétrico de propósito. "Estou pesado" é um pedido ("hoje quero algo
 * leve"); "estou leve" não é o contrário disso — ninguém pede comida pesada
 * por estar com boa digestão. Tratar os dois como simétricos empurraria o
 * prato mais pesado do acervo para quem está bem, o que não serve a ninguém.
 */
function notaDaDigestao(receita: ReceitaDoAcervo, contexto: ContextoUsuario): number {
  if (contexto.checkin.digestao !== 'pesada') return 0;

  if (receita.digestao === 'leve') return 1;
  if (receita.digestao === 'media') return 0.5;
  return 0;
}

/**
 * A mesma leitura da etapa 8, reaproveitada: o dosha com mais sinais hoje.
 *
 * Sem sinal nenhum, cai na constituição do perfil — aqui ela pode servir
 * sozinha, porque o resultado é a ordem de uma lista de receitas, e não uma
 * afirmação sobre o dosha da pessoa. É a diferença para a etapa 8, onde
 * AYU-001 proíbe decidir pela constituição.
 */
function notaDoAyurveda(receita: ReceitaDoAcervo, contexto: ContextoUsuario): number {
  if (receita.doshas.length === 0) return 0;

  const porSinais = sinaisAyurvedicos(contexto);
  const dosha = porSinais.sort((a, b) => b.sinais.length - a.sinais.length)[0]?.dosha;

  const referencia = dosha ?? contexto.perfil.constituicao;
  if (!referencia) return 0;

  return receita.doshas.includes(referencia) ? 1 : 0;
}

/** Receita sem horário serve a qualquer hora — vale o mesmo que a da hora certa. */
function notaDoHorario(receita: ReceitaDoAcervo, agora: Date): number {
  if (receita.horarios.length === 0) return 1;
  return receita.horarios.includes(periodoDoDia(agora)) ? 1 : 0;
}
