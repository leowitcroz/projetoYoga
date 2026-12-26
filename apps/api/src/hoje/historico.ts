import type { Modalidade, PerfilDeEfeito, PraticaRealizada } from '@life/shared';

/**
 * Traduz os eventos de uso no histórico que o motor lê (F6.3, MOT-20).
 *
 * Função pura, fora do serviço, porque é ela que o aprendizado inteiro
 * consome: se uma coluna deixar de atravessar, sete das oito regras APR
 * param de disparar em silêncio — sem erro, sem log, só recomendação que não
 * aprende. É o tipo de falha que só um teste direto pega.
 */

/** A linha do `PracticeEvent`, com só o que o histórico aproveita. */
export interface EventoDoBanco {
  conteudoId: string;
  dia: string;
  hora: number | null;
  tipo: string;
  gostou: boolean | null;
  intensidadePercebida: string | null;
  comparacao: string | null;
  criadoEm: Date;
}

/** A linha do `Content` correspondente. */
export interface PraticaDoBanco {
  id: string;
  trilhaId?: string | null;
  ordemTrilha?: number | null;
  duracaoMin: number;
  modalidade: string;
  professor?: string | null;
  caracteristicas: unknown;
}

const DIMENSOES: (keyof PerfilDeEfeito)[] = [
  'intensidade',
  'mobilidade',
  'respiracaoCalma',
  'yogaNidra',
  'relaxamento',
  'ativacao',
];

function paraEfeito(valor: unknown): PerfilDeEfeito | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;

  const bruto = valor as Record<string, unknown>;
  const efeito = {} as PerfilDeEfeito;
  for (const dimensao of DIMENSOES) {
    const numero = bruto[dimensao];
    efeito[dimensao] = typeof numero === 'number' ? numero : 0;
  }
  return efeito;
}

/**
 * `null` do banco vira ausente no motor, nunca um valor.
 *
 * O feedback é opcional (PRA-05): pular sem responder é resposta válida.
 * Transformar o vazio em `false` ou em "na medida" inventaria uma opinião que
 * ninguém deu, e as regras que contam ocorrências disparariam sozinhas.
 */
function ouNada<T>(valor: T | null): T | undefined {
  return valor === null ? undefined : valor;
}

export function paraHistorico(
  eventos: EventoDoBanco[],
  praticas: PraticaDoBanco[],
): PraticaRealizada[] {
  const porId = new Map(praticas.map((pratica) => [pratica.id, pratica]));

  return eventos.map((evento) => {
    // A prática pode ter saído do catálogo depois do evento. A linha fica, com
    // os campos do conteúdo ausentes: uma regra APR que precise de duração
    // simplesmente não conta esta prática, em vez de contar com `undefined`.
    const pratica = porId.get(evento.conteudoId);

    return {
      conteudoId: evento.conteudoId,
      dia: evento.dia,
      trilhaId: pratica?.trilhaId ?? undefined,
      ordemTrilha: pratica?.ordemTrilha ?? undefined,
      evento: evento.tipo as PraticaRealizada['evento'],
      duracaoMin: pratica?.duracaoMin,
      modalidade: pratica?.modalidade as Modalidade | undefined,
      professor: pratica?.professor ?? undefined,
      gostou: ouNada(evento.gostou),
      intensidadePercebida: ouNada(
        evento.intensidadePercebida,
      ) as PraticaRealizada['intensidadePercebida'],
      comparacao: ouNada(evento.comparacao) as PraticaRealizada['comparacao'],
      caracteristicas: pratica ? paraEfeito(pratica.caracteristicas) : undefined,
      // A hora de quem praticou, para a observação de horário do EU-02. Vem do
      // aparelho, como `dia` (CHK-02): `criadoEm` é o relógio do processo, e com
      // ele uma API em UTC chamava de noite o que um aluno em BRT fez às 17h.
      // Sem a coluna, o horário não é afirmado — é melhor não ter observação
      // de horário do que ter uma errada.
      hora: ouNada(evento.hora),
    };
  });
}
