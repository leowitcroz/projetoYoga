import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Papel } from '../auth/papeis.guard.js';
import type { ReceitaDto } from './dto/receita.dto.js';
import {
  comoFicha,
  patchDeAprovacao,
  patchDeDevolucao,
  patchDeEdicao,
  patchDeRevisao,
  statusVisivel,
} from './fluxo-de-aprovacao.js';

/** Quantas vezes insistir quando dois cadastros disputam o mesmo número. */
const TENTATIVAS_DE_ID = 5;

/** P2002 é o código do Prisma para chave única repetida. */
function ehIdRepetido(problema: unknown): boolean {
  return (problema as { code?: string })?.code === 'P2002';
}

/**
 * Receitas pelo lado de quem cataloga (ADM-07).
 *
 * Fecha a pendência P-08: receita só entrava pelo seed, então a equipe não
 * publicava nenhuma sozinha. O fluxo é o mesmo do catálogo, e as decisões dele
 * moram em `fluxo-de-aprovacao.ts` — aqui ficam só as consultas.
 */
@Injectable()
export class ReceitasService {
  constructor(private readonly prisma: PrismaService) {}

  private podeVerTudo(papel: Papel): boolean {
    return papel === 'MASTER' || papel === 'ADMIN';
  }

  async listar(usuarioId: string, papel: Papel, status?: string) {
    const linhas = await this.prisma.recipe.findMany({
      where: this.podeVerTudo(papel) ? {} : { autorId: usuarioId },
      orderBy: { atualizadoEm: 'desc' },
      select: {
        id: true,
        titulo: true,
        subtitulo: true,
        tempoMin: true,
        dificuldade: true,
        destaqueHoje: true,
        status: true,
        statusDoPendente: true,
        comentarioRevisao: true,
        atualizadoEm: true,
        autor: { select: { nome: true } },
        categoria: { select: { id: true, nome: true, slug: true } },
      },
    });

    // Igual ao catálogo: o status que o painel mostra é o da edição pendente
    // quando existe uma, então o filtro é aplicado depois da consulta.
    return linhas
      .map(({ statusDoPendente, ...linha }) => ({
        ...linha,
        status: statusVisivel({ ...linha, statusDoPendente, rascunhoPendente: null }),
        temEdicaoPendente: statusDoPendente !== null,
      }))
      .filter((linha) => !status || linha.status === status);
  }

  /** O que está esperando o master (F3.9), já com o texto que ele vai aprovar. */
  async fila() {
    const linhas = await this.prisma.recipe.findMany({
      where: { OR: [{ status: 'EM_REVISAO' }, { statusDoPendente: 'EM_REVISAO' }] },
      orderBy: { atualizadoEm: 'asc' },
      select: {
        id: true,
        titulo: true,
        tempoMin: true,
        atualizadoEm: true,
        rascunhoPendente: true,
        autor: { select: { nome: true } },
      },
    });

    return linhas.map(({ rascunhoPendente, ...linha }) => {
      const pendente = comoFicha(rascunhoPendente);
      return {
        ...linha,
        titulo: (pendente?.titulo as string) ?? linha.titulo,
        tempoMin: (pendente?.tempoMin as number) ?? linha.tempoMin,
        temEdicaoPendente: pendente !== null,
      };
    });
  }

  async buscar(id: string, usuarioId: string, papel: Papel) {
    const receita = await this.linha(id);

    if (!this.podeVerTudo(papel) && receita.autorId !== usuarioId) {
      throw new ForbiddenException('Esta receita é de outro professor');
    }

    const { rascunhoPendente, statusDoPendente, objetivos, ...colunas } = receita;
    return {
      ...colunas,
      objetivoIds: objetivos.map((ligacao) => ligacao.objectiveId),
      // A edição pendente por cima: quem abre a ficha precisa ver o que mandou.
      ...(comoFicha(rascunhoPendente) ?? {}),
      id: receita.id,
      status: statusVisivel(receita),
      temEdicaoPendente: statusDoPendente !== null,
    };
  }

  async criar(usuarioId: string, dados: ReceitaDto) {
    const { objetivoIds, ...colunas } = await this.paraColunas(dados);

    for (let tentativa = 0; tentativa < TENTATIVAS_DE_ID; tentativa++) {
      try {
        const id = await this.gerarId();
        return await this.prisma.$transaction(async (tx) => {
          const criada = await tx.recipe.create({
            data: { id, autorId: usuarioId, status: 'RASCUNHO', ...colunas },
            select: { id: true, titulo: true, status: true },
          });
          await tx.recipeObjectiveLink.createMany({
            data: objetivoIds.map((objectiveId) => ({ recipeId: id, objectiveId })),
            skipDuplicates: true,
          });
          return criada;
        });
      } catch (problema) {
        if (!ehIdRepetido(problema)) throw problema;
      }
    }

    throw new BadRequestException('Muita gente cadastrando ao mesmo tempo. Salve de novo');
  }

  async atualizar(id: string, usuarioId: string, papel: Papel, dados: ReceitaDto) {
    await this.buscar(id, usuarioId, papel);
    const atual = await this.linha(id);
    const { objetivoIds, ...colunas } = await this.paraColunas(dados);
    const patch = patchDeEdicao(atual, { ...colunas, objetivoIds });

    await this.prisma.$transaction(async (tx) => {
      const { objetivoIds: idsDoPatch, ...dadosDoPatch } = patch.dados;
      void idsDoPatch;

      await tx.recipe.update({
        where: { id },
        data: {
          ...(dadosDoPatch as Prisma.RecipeUpdateInput),
          ...(patch.nasColunas ? { rascunhoPendente: Prisma.DbNull } : {}),
        },
      });

      // Os objetivos são tabela de ligação, e não coluna: numa edição que está
      // esperando revisão eles viajam dentro do `rascunhoPendente`, porque
      // trocá-los agora mudaria o filtro da aba Cozinha antes da aprovação.
      if (patch.nasColunas) await this.gravarObjetivos(tx, id, objetivoIds);
    });

    return { id, titulo: dados.titulo, status: statusVisivel({ ...atual, ...patch.dados }) };
  }

  async enviarParaRevisao(id: string, usuarioId: string, papel: Papel) {
    await this.buscar(id, usuarioId, papel);
    const receita = await this.linha(id);

    await this.prisma.recipe.update({
      where: { id },
      data: patchDeRevisao(receita, 'Esta receita') as Prisma.RecipeUpdateInput,
    });

    return { id, status: 'EM_REVISAO' as const };
  }

  /** Só o master aprova, e nunca a própria receita (ADM-06). */
  async aprovar(id: string, usuarioId: string) {
    const receita = await this.linha(id);
    if (receita.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar a sua receita');
    }

    const { limparRascunho, objetivoIds, ...patch } = patchDeAprovacao(receita);

    await this.prisma.$transaction(async (tx) => {
      await tx.recipe.update({
        where: { id },
        data: {
          ...(patch as Prisma.RecipeUpdateInput),
          ...(limparRascunho ? { rascunhoPendente: Prisma.DbNull } : {}),
        },
      });

      // Aprovar a edição é publicá-la: os objetivos que viajaram no rascunho
      // passam a valer agora.
      if (Array.isArray(objetivoIds)) {
        await this.gravarObjetivos(tx, id, objetivoIds as string[]);
      }
    });

    return { id, status: 'APROVADO' as const };
  }

  async devolver(id: string, usuarioId: string, comentario: string) {
    const receita = await this.linha(id);
    if (receita.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar a sua receita');
    }

    await this.prisma.recipe.update({
      where: { id },
      data: patchDeDevolucao(receita, comentario) as Prisma.RecipeUpdateInput,
    });

    return { id, status: 'DEVOLVIDO' as const, comentarioRevisao: comentario };
  }

  /** A linha de verdade, sem a edição pendente por cima. */
  private async linha(id: string) {
    const receita = await this.prisma.recipe.findUnique({
      where: { id },
      include: { objetivos: { select: { objectiveId: true } } },
    });
    if (!receita) throw new NotFoundException('Receita não encontrada');
    return receita;
  }

  private async gravarObjetivos(
    tx: Prisma.TransactionClient,
    recipeId: string,
    objetivoIds: string[],
  ) {
    await tx.recipeObjectiveLink.deleteMany({ where: { recipeId } });
    await tx.recipeObjectiveLink.createMany({
      data: objetivoIds.map((objectiveId) => ({ recipeId, objectiveId })),
      skipDuplicates: true,
    });
  }

  /** Ids no formato do acervo: REC-001, REC-002... */
  private async gerarId(): Promise<string> {
    const ultima = await this.prisma.recipe.findFirst({
      where: { id: { startsWith: 'REC-' } },
      orderBy: { id: 'desc' },
      select: { id: true },
    });

    const numero = ultima ? Number(ultima.id.replace('REC-', '')) + 1 : 1;
    return `REC-${String(numero).padStart(3, '0')}`;
  }

  private async paraColunas(dados: ReceitaDto) {
    // A categoria e os objetivos são chave estrangeira: id inventado viraria
    // erro 500 do banco em vez de "essa categoria não existe".
    const categoria = await this.prisma.recipeCategory.findUnique({
      where: { id: dados.categoriaId },
      select: { id: true, ativo: true },
    });
    if (!categoria?.ativo) {
      throw new BadRequestException('Escolha uma categoria de receita que exista e esteja ativa');
    }

    if (dados.objetivoIds.length > 0) {
      const achados = await this.prisma.recipeObjective.count({
        where: { id: { in: dados.objetivoIds }, ativo: true },
      });
      if (achados !== dados.objetivoIds.length) {
        throw new BadRequestException('Um dos objetivos escolhidos não existe ou está inativo');
      }
    }

    return {
      titulo: dados.titulo.trim(),
      subtitulo: dados.subtitulo?.trim() || null,
      imagemUrl: dados.imagemUrl?.trim() || null,
      tempoMin: dados.tempoMin,
      dificuldade: dados.dificuldade,
      destaqueTag: dados.destaqueTag?.trim() || null,
      categoriaId: dados.categoriaId,
      ingredientes: dados.ingredientes.map((item) => item.trim()),
      preparo: dados.preparo.map((passo) => passo.trim()),
      nutricao: dados.nutricao?.trim() || null,
      ayurveda: dados.ayurveda?.trim() || null,
      alergenos: dados.alergenos,
      destaqueHoje: dados.destaqueHoje ?? false,
      objetivoIds: dados.objetivoIds,
    };
  }
}
