/**
 * A semana ISO de um dia do calendário (AYV-02).
 *
 * Semana ISO — segunda a domingo, e a semana 1 é a que contém a primeira
 * quinta-feira do ano — e não "sete dias desde a última resposta": o que o
 * requisito chama de semanal é a semana da pessoa, não um intervalo que
 * desliza um pouco a cada vez que ela responde mais tarde.
 *
 * Tudo em UTC: `new Date('2026-12-21')` é meia-noite UTC, e lido como hora
 * local a oeste de Greenwich vira o dia 20 — um domingo, e a semana sairia
 * errada por um para metade do planeta.
 */
export function semanaDe(dia: string): string {
  const [ano, mes, data] = dia.split('-').map(Number);
  const quinta = new Date(Date.UTC(ano!, mes! - 1, data!));

  // A quinta-feira da mesma semana decide o ano da semana: é a definição ISO,
  // e é o que faz 3 de janeiro cair em "2026-W53" em vez de "2027-W01".
  quinta.setUTCDate(quinta.getUTCDate() + 3 - diaDaSemana(quinta));

  const primeiraQuinta = new Date(Date.UTC(quinta.getUTCFullYear(), 0, 4));
  primeiraQuinta.setUTCDate(primeiraQuinta.getUTCDate() + 3 - diaDaSemana(primeiraQuinta));

  const UMA_SEMANA = 7 * 86_400_000;
  const numero = Math.round((quinta.getTime() - primeiraQuinta.getTime()) / UMA_SEMANA) + 1;

  return `${quinta.getUTCFullYear()}-W${String(numero).padStart(2, '0')}`;
}

/** Segunda = 0, domingo = 6 — a contagem ISO, e não a do JavaScript. */
function diaDaSemana(data: Date): number {
  return (data.getUTCDay() + 6) % 7;
}
