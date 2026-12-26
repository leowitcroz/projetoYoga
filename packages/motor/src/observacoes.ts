import type { ObservacaoDaJornada, PraticaRealizada } from '@life/shared';

import { diasAtras, foiConcluida } from './historico.js';

/**
 * "Minha jornada" (EU-02) — o que o uso recente mostra sobre quem pratica.
 *
 * Devolve observações, não frases. A tela é quem escreve, e é lá que a seção 9
 * é conferida por teste: assim há um lugar só onde um texto pode afirmar
 * causa ou cobrar, em vez de dois.
 *
 * Tudo aqui olha só o que foi **concluído**. Observar o que a pessoa começou e
 * não terminou viraria cobrança, que é o que o JOR-002 recusa quando diz "sem
 * punição por falha".
 */

/** A janela que descreve o presente de quem pratica (a mesma do JOR-002). */
const JANELA_EM_DIAS = 28;

/**
 * A partir de quantos dias parados a volta conta como retomada.
 *
 * Oito, e não sete: intervalo de exatamente uma semana é rotina semanal. Quem
 * pratica toda segunda-feira nunca saiu, e dizer "que bom ter você de volta"
 * a essa pessoa — toda semana — é o app lendo mal a vida dela.
 */
const PAUSA_QUE_CONTA = 8;

function faixaDeDuracao(minutos: number): string {
  if (minutos < 20) return 'ate-20';
  if (minutos <= 30) return '20-30';
  if (minutos <= 45) return '30-45';
  return '45-mais';
}

function periodo(hora: number): string {
  if (hora < 12) return 'manha';
  if (hora < 18) return 'tarde';
  return 'noite';
}

function maisFrequente(valores: string[]): { valor: string; vezes: number } | undefined {
  const contagem = new Map<string, number>();
  for (const valor of valores) contagem.set(valor, (contagem.get(valor) ?? 0) + 1);

  let melhor: { valor: string; vezes: number } | undefined;
  for (const [valor, vezes] of contagem) {
    // Empate decidido pelo nome, para a saída não depender da ordem do banco.
    if (!melhor || vezes > melhor.vezes || (vezes === melhor.vezes && valor < melhor.valor)) {
      melhor = { valor, vezes };
    }
  }
  return melhor;
}

export function observarJornada(
  historico: PraticaRealizada[],
  hoje: string,
  minimoDeOcorrencias: number,
): ObservacaoDaJornada[] {
  const feitas = historico.filter(
    (item) => foiConcluida(item) && diasAtras(item.dia, hoje) <= JANELA_EM_DIAS,
  );

  if (feitas.length < minimoDeOcorrencias) return [];

  const observacoes: ObservacaoDaJornada[] = [];

  const duracao = maisFrequente(
    feitas
      .map((item) => item.duracaoMin)
      .filter((minutos): minutos is number => minutos !== undefined)
      .map(faixaDeDuracao),
  );
  if (duracao && duracao.vezes >= minimoDeOcorrencias) {
    observacoes.push({ id: 'OBS-duracao', valor: duracao.valor, ocorrencias: duracao.vezes });
  }

  const horario = maisFrequente(
    feitas
      .map((item) => item.hora)
      .filter((hora): hora is number => hora !== undefined)
      .map(periodo),
  );
  if (horario && horario.vezes >= minimoDeOcorrencias) {
    observacoes.push({ id: 'OBS-horario', valor: horario.valor, ocorrencias: horario.vezes });
  }

  const modalidade = maisFrequente(
    feitas
      .map((item) => item.modalidade)
      .filter((nome): nome is NonNullable<typeof nome> => nome !== undefined),
  );
  if (modalidade && modalidade.vezes >= minimoDeOcorrencias) {
    observacoes.push({
      id: 'OBS-modalidade',
      valor: modalidade.valor,
      ocorrencias: modalidade.vezes,
    });
  }

  // Dias distintos, e não práticas: duas no mesmo dia são um dia de prática.
  // Contar linhas premiaria quem faz duas numa tarde e some a semana inteira.
  const dias = new Set(feitas.map((item) => item.dia));
  observacoes.push({
    id: 'OBS-constancia',
    valor: String(dias.size),
    ocorrencias: feitas.length,
  });

  const pausa = maiorPausa([...dias].sort());
  if (pausa >= PAUSA_QUE_CONTA) {
    observacoes.push({ id: 'OBS-retomada', valor: String(pausa), ocorrencias: feitas.length });
  }

  return observacoes;
}

/** O maior intervalo, em dias, entre dois dias de prática seguidos. */
function maiorPausa(diasOrdenados: string[]): number {
  let maior = 0;
  for (let i = 1; i < diasOrdenados.length; i += 1) {
    const anterior = diasOrdenados[i - 1];
    const atual = diasOrdenados[i];
    if (anterior === undefined || atual === undefined) continue;
    maior = Math.max(maior, diasAtras(anterior, atual));
  }
  return maior;
}
