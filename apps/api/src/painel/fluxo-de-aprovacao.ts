import { BadRequestException } from '@nestjs/common';
import type { $Enums } from '../generated/prisma/client.js';

type Status = $Enums.ContentStatus;

/**
 * O fluxo de aprovação (ADM-06), separado de qualquer tabela.
 *
 * Três entidades passam por ele — prática, receita e orientação (ADM-07) — e
 * repetir as decisões em três serviços era repetir também o erro do F3.10:
 * gravar a edição de algo publicado por cima das colunas tirava o conteúdo do
 * ar, porque o app só lê o que está APROVADO. Aqui a decisão é uma só, e dá
 * para testá-la sem subir banco.
 *
 * A regra que organiza tudo: **`status` descreve a versão publicada,
 * `statusDoPendente` descreve a edição que espera revisão.** Recusar uma
 * edição não despublica o que já estava no ar.
 */
export interface LinhaComFluxo {
  status: Status;
  statusDoPendente: Status | null;
  rascunhoPendente: unknown;
  /** As colunas da própria linha, para comparar com a ficha que chegou. */
  [coluna: string]: unknown;
}

/**
 * O `rascunhoPendente` é `Json?`, e o Prisma o entrega como `JsonValue | null`:
 * pode ser número, texto ou lista. Só interessa quando é um objeto, que é como
 * o `patchDeEdicao` grava.
 */
export function comoFicha(valor: unknown): Record<string, unknown> | null {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
  return valor as Record<string, unknown>;
}

/** O status que o painel mostra: o da edição pendente, quando há uma. */
export function statusVisivel(linha: LinhaComFluxo): Status {
  return linha.statusDoPendente ?? linha.status;
}

/** `true` quando existe uma versão publicada que não pode sair do ar. */
function temVersaoNoAr(linha: LinhaComFluxo): boolean {
  return linha.status === 'APROVADO';
}

export interface PatchDeEdicao {
  /** `false` quando a ficha vai esperar no rascunho em vez de ir para as colunas. */
  nasColunas: boolean;
  dados: Record<string, unknown>;
}

/**
 * O que gravar ao salvar uma ficha editada.
 *
 * Quem chama precisa traduzir `rascunhoPendente: null` para o nulo que o
 * Prisma exige em campo Json (`Prisma.DbNull`).
 */
/**
 * `true` quando a ficha que chegou é, campo a campo, a que já está gravada.
 *
 * O formulário do painel devolve a ficha inteira a cada gravação, então salvar
 * sem mexer no texto chega aqui como uma "edição". Tratá-la como tal mandaria
 * para a fila do master um conteúdo publicado que ninguém editou.
 */
function mesmaFicha(linha: LinhaComFluxo, ficha: Record<string, unknown>): boolean {
  return Object.entries(ficha).every(
    ([campo, valor]) => JSON.stringify(valor ?? null) === JSON.stringify(linha[campo] ?? null),
  );
}

export function patchDeEdicao(linha: LinhaComFluxo, ficha: Record<string, unknown>): PatchDeEdicao {
  if (temVersaoNoAr(linha) && !mesmaFicha(linha, ficha)) {
    return {
      nasColunas: false,
      dados: {
        rascunhoPendente: ficha,
        statusDoPendente: 'EM_REVISAO' satisfies Status,
        comentarioRevisao: null,
      },
    };
  }

  return { nasColunas: true, dados: { ...ficha, statusDoPendente: null } };
}

/**
 * O que gravar ao mandar para a fila do master (F3.9).
 *
 * `nome` entra na mensagem de recusa: quem está no painel precisa ler "Esta
 * prática já está na fila", não um aviso genérico sobre "o item".
 */
export function patchDeRevisao(linha: LinhaComFluxo, nome = 'Isto'): Record<string, unknown> {
  if (statusVisivel(linha) === 'EM_REVISAO') {
    throw new BadRequestException(`${nome} já está na fila de revisão`);
  }

  if (linha.statusDoPendente !== null) {
    return { statusDoPendente: 'EM_REVISAO' satisfies Status, comentarioRevisao: null };
  }

  // Aprovado e sem edição pendente: não há o que revisar, e mexer no `status`
  // da linha publicada tiraria do ar o que o app está mostrando agora.
  if (linha.status === 'APROVADO') {
    throw new BadRequestException(`${nome} já está aprovado, e não há mudança para revisar`);
  }

  return { status: 'EM_REVISAO' satisfies Status, comentarioRevisao: null };
}

/**
 * O que gravar ao aprovar.
 *
 * Quando existe edição pendente, aprovar é publicá-la: a ficha que esperava
 * passa para as colunas, que são o que o app lê. O `limparRascunho: true`
 * avisa quem chama para trocar por `Prisma.DbNull`.
 */
export function patchDeAprovacao(linha: LinhaComFluxo): Record<string, unknown> {
  if (statusVisivel(linha) !== 'EM_REVISAO') {
    throw new BadRequestException('Só é possível aprovar o que está em revisão');
  }

  if (linha.statusDoPendente !== null) {
    return {
      ...(comoFicha(linha.rascunhoPendente) ?? {}),
      status: 'APROVADO' satisfies Status,
      statusDoPendente: null,
      comentarioRevisao: null,
      limparRascunho: true,
    };
  }

  return { status: 'APROVADO' satisfies Status, comentarioRevisao: null };
}

/** O que gravar ao devolver com comentário. */
export function patchDeDevolucao(
  linha: LinhaComFluxo,
  comentario: string,
): Record<string, unknown> {
  // Mesma guarda da aprovação: devolver é a resposta a um pedido de revisão.
  // Sem isso, devolver algo publicado punha `DEVOLVIDO` na linha no ar.
  if (statusVisivel(linha) !== 'EM_REVISAO') {
    throw new BadRequestException('Só é possível devolver o que está em revisão');
  }

  if (linha.statusDoPendente !== null) {
    return { statusDoPendente: 'DEVOLVIDO' satisfies Status, comentarioRevisao: comentario };
  }

  return { status: 'DEVOLVIDO' satisfies Status, comentarioRevisao: comentario };
}
