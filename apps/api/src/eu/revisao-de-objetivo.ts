/**
 * EU-03 — "Seu objetivo principal continua sendo…? Sim / Quero ajustar".
 *
 * A Matriz diz "entre 30 e 45 dias". Duas coisas ela não diz, e o código
 * precisa decidir:
 *
 *  - **o que acontece depois dos 45.** Aqui a janela é quando a pergunta
 *    *começa*, não quando ela expira: quem não abriu o app por dois meses
 *    não perdeu a revisão, perdeu o aviso. Sumir aos 46 dias faria a única
 *    pessoa que mais precisa revisar o objetivo — a que ficou longe — ser
 *    exatamente a que nunca é perguntada;
 *  - **se ela volta.** Volta, trinta dias depois da resposta. Objetivo muda,
 *    e perguntar uma vez na vida seria o mesmo que não perguntar.
 */

/** Quantos dias de conta (ou desde a última resposta) até a pergunta aparecer. */
const DIAS_ATE_PERGUNTAR = 30;

export interface PerfilParaRevisao {
  /** Quando a conta começou, AAAA-MM-DD. */
  criadoEm: string;
  /** Quando a pessoa respondeu pela última vez, ou `null` se nunca respondeu. */
  objetivoRevisadoEm: string | null;
}

export function cabeRevisao(perfil: PerfilParaRevisao | null, hoje: string): boolean {
  if (!perfil) return false;

  // A contagem reinicia a cada resposta: o marco é a última vez que a pessoa
  // falou sobre o objetivo, seja respondendo, seja criando a conta.
  const marco = perfil.objetivoRevisadoEm ?? perfil.criadoEm;

  return diasEntre(marco, hoje) >= DIAS_ATE_PERGUNTAR;
}

/** Comparação por UTC: `new Date('2026-12-24')` muda de dia conforme o fuso. */
function diasEntre(antes: string, depois: string): number {
  return Math.floor((emUtc(depois) - emUtc(antes)) / 86_400_000);
}

function emUtc(dia: string): number {
  const [ano, mes, data] = dia.split('-').map(Number);
  return Date.UTC(ano ?? 1970, (mes ?? 1) - 1, data ?? 1);
}
