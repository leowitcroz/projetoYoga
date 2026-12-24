import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { comoFicha } from './fluxo-de-aprovacao.js';

/** O que o master pode receber para revisar. */
export type TipoNaFila = 'pratica' | 'receita' | 'orientacao' | 'curso';

export interface ItemDaFila {
  id: string;
  tipo: TipoNaFila;
  titulo: string;
  /** A linha de baixo do cartão, já pronta: cada tipo descreve a si mesmo. */
  detalhe: string;
  atualizadoEm: Date;
  autor: { nome: string } | null;
}

/**
 * A fila "Aguardando revisão" (F3.9), somando os quatro tipos.
 *
 * Desde o ADM-07, receita e orientação passam pelo mesmo fluxo; desde o
 * F5.1b, o curso também. Uma fila que
 * só enxergasse prática deixaria o master sem ver o que precisa aprovar, e
 * aprovação que ninguém vê não é aprovação.
 *
 * O título e o detalhe vêm da edição pendente quando há uma: o master precisa
 * ver o que vai aprovar, não o que está no ar.
 */
@Injectable()
export class FilaService {
  constructor(private readonly prisma: PrismaService) {}

  /** `status` ou `statusDoPendente` em revisão: as duas coisas entram na fila. */
  private readonly esperando = {
    OR: [{ status: 'EM_REVISAO' as const }, { statusDoPendente: 'EM_REVISAO' as const }],
  };

  async listar(): Promise<ItemDaFila[]> {
    const [praticas, receitas, orientacoes, cursos] = await Promise.all([
      this.prisma.content.findMany({
        where: this.esperando,
        select: {
          id: true,
          titulo: true,
          modalidade: true,
          duracaoMin: true,
          atualizadoEm: true,
          rascunhoPendente: true,
          autor: { select: { nome: true } },
        },
      }),
      this.prisma.recipe.findMany({
        where: this.esperando,
        select: {
          id: true,
          titulo: true,
          tempoMin: true,
          atualizadoEm: true,
          rascunhoPendente: true,
          autor: { select: { nome: true } },
        },
      }),
      this.prisma.ayurvedaGuidance.findMany({
        where: this.esperando,
        select: {
          id: true,
          titulo: true,
          dosha: true,
          atualizadoEm: true,
          rascunhoPendente: true,
          autor: { select: { nome: true } },
        },
      }),
      this.prisma.course.findMany({
        where: this.esperando,
        select: {
          id: true,
          titulo: true,
          tema: true,
          atualizadoEm: true,
          rascunhoPendente: true,
          autor: { select: { nome: true } },
          _count: { select: { aulas: true } },
        },
      }),
    ]);

    const itens: ItemDaFila[] = [
      ...praticas.map((linha) => {
        const ficha = comoFicha(linha.rascunhoPendente);
        const modalidade = (ficha?.modalidade as string) ?? linha.modalidade;
        const minutos = (ficha?.duracaoMin as number) ?? linha.duracaoMin;
        return {
          id: linha.id,
          tipo: 'pratica' as const,
          titulo: (ficha?.titulo as string) ?? linha.titulo,
          detalhe: `${modalidade} · ${minutos} min`,
          atualizadoEm: linha.atualizadoEm,
          autor: linha.autor,
        };
      }),
      ...receitas.map((linha) => {
        const ficha = comoFicha(linha.rascunhoPendente);
        const minutos = (ficha?.tempoMin as number) ?? linha.tempoMin;
        return {
          id: linha.id,
          tipo: 'receita' as const,
          titulo: (ficha?.titulo as string) ?? linha.titulo,
          detalhe: `Receita · ${minutos} min`,
          atualizadoEm: linha.atualizadoEm,
          autor: linha.autor,
        };
      }),
      ...orientacoes.map((linha) => {
        const ficha = comoFicha(linha.rascunhoPendente);
        const dosha = (ficha?.dosha as string) ?? linha.dosha;
        return {
          id: linha.id,
          tipo: 'orientacao' as const,
          titulo: (ficha?.titulo as string) ?? linha.titulo,
          detalhe: `Ayurveda · ${dosha}`,
          atualizadoEm: linha.atualizadoEm,
          autor: linha.autor,
        };
      }),
      ...cursos.map((linha) => {
        const ficha = comoFicha(linha.rascunhoPendente);
        const tema = (ficha?.tema as string) ?? linha.tema;
        const aulas = Array.isArray(ficha?.aulas) ? ficha.aulas.length : linha._count.aulas;
        return {
          id: linha.id,
          tipo: 'curso' as const,
          titulo: (ficha?.titulo as string) ?? linha.titulo,
          detalhe: `Curso · ${tema} · ${aulas} ${aulas === 1 ? 'aula' : 'aulas'}`,
          atualizadoEm: linha.atualizadoEm,
          autor: linha.autor,
        };
      }),
    ];

    // Do mais antigo para o mais novo: quem esperou mais aparece primeiro.
    // A ordenação é aqui, e não no banco, porque são três consultas.
    return itens.sort((um, outro) => um.atualizadoEm.getTime() - outro.atualizadoEm.getTime());
  }
}
