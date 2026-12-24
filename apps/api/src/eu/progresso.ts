import type { MeuProgresso } from '@life/shared';

/**
 * A conta do "Meu progresso" (EU-01), sem Prisma e sem relógio.
 *
 * Fica separada do service pelo mesmo motivo que o motor fica separado da API:
 * aqui estão as bordas — a virada do dia, a virada da semana, duas práticas no
 * mesmo dia —, e borda se testa sem subir banco.
 *
 * **Datas são comparadas como AAAA-MM-DD, nunca por `new Date(dia)`.** O
 * construtor do JavaScript lê "2026-12-24" como meia-noite **UTC** e devolve
 * o dia anterior para quem está a oeste de Greenwich: foi o defeito que a
 * revisão da Fase 4 achou nos modificadores do motor.
 */
export interface LinhasDoProgresso {
  /** Uma linha por prática concluída. A mesma prática repetida é outra linha. */
  eventos: { dia: string; duracaoMin: number }[];
  aulas: number;
  receitas: number;
  /** A meta que a pessoa escolheu; vazia = a padrão da config vigente. */
  frequenciaDesejada: number | null;
}

export function calcularProgresso(
  linhas: LinhasDoProgresso,
  hoje: string,
  metaPadrao: number,
): MeuProgresso {
  const dias = new Set(linhas.eventos.map((evento) => evento.dia));

  return {
    praticas: linhas.eventos.length,
    diasSeguidos: contarOfensiva(dias, hoje),
    minutosTotais: linhas.eventos.reduce((soma, evento) => soma + evento.duracaoMin, 0),
    aulasConcluidas: linhas.aulas,
    receitasSalvas: linhas.receitas,
    semana: {
      feitas: [...dias].filter((dia) => dia >= segundaDa(hoje) && dia <= hoje).length,
      meta: linhas.frequenciaDesejada ?? metaPadrao,
    },
  };
}

/**
 * Dias seguidos com prática, contando para trás.
 *
 * **Começa em ontem quando hoje ainda está vazio.** Zerar a ofensiva às 00h01
 * de quem praticou ontem à noite seria punir por não ter praticado *ainda*, e
 * o JOR-002 manda "sem punição por falha". Quem praticou hoje conta hoje.
 */
function contarOfensiva(dias: Set<string>, hoje: string): number {
  let quantos = 0;
  let cursor = dias.has(hoje) ? hoje : diaAnterior(hoje);

  while (dias.has(cursor)) {
    quantos += 1;
    cursor = diaAnterior(cursor);
  }

  return quantos;
}

/** A segunda-feira da semana de `dia`. A semana é segunda a domingo. */
function segundaDa(dia: string): string {
  const momento = emUtc(dia);
  // `getUTCDay()` dá 0 no domingo; aqui a semana começa na segunda, então o
  // domingo é o sétimo dia e volta seis, não zero.
  const diaDaSemana = (new Date(momento).getUTCDay() + 6) % 7;
  return formatar(momento - diaDaSemana * UM_DIA);
}

function diaAnterior(dia: string): string {
  return formatar(emUtc(dia) - UM_DIA);
}

const UM_DIA = 86_400_000;

function emUtc(dia: string): number {
  const [ano, mes, data] = dia.split('-').map(Number);
  return Date.UTC(ano ?? 1970, (mes ?? 1) - 1, data ?? 1);
}

function formatar(momento: number): string {
  return new Date(momento).toISOString().slice(0, 10);
}
