import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Papel } from '../auth/papeis.guard.js';
import type { OrientacaoDto } from './dto/orientacao.dto.js';
import {
  comoFicha,
  patchDeAprovacao,
  patchDeDevolucao,
  patchDeEdicao,
  patchDeRevisao,
  statusVisivel,
} from './fluxo-de-aprovacao.js';
import { proximoId } from './proximo-id.js';

const TENTATIVAS_DE_ID = 5;

function ehIdRepetido(problema: unknown): boolean {
  return (problema as { code?: string })?.code === 'P2002';
}

/**
 * Orientações ayurvédicas pelo lado de quem cataloga (ADM-07).
 *
 * Mesmo fluxo do catálogo e das receitas; as decisões moram em
 * `fluxo-de-aprovacao.ts`.
 */
@Injectable()
export class OrientacoesService {
  constructor(private readonly prisma: PrismaService) {}

  private podeVerTudo(papel: Papel): boolean {
    return papel === 'MASTER' || papel === 'ADMIN';
  }

  async listar(usuarioId: string, papel: Papel, status?: string) {
    const linhas = await this.prisma.ayurvedaGuidance.findMany({
      where: this.podeVerTudo(papel) ? {} : { autorId: usuarioId },
      orderBy: { atualizadoEm: 'desc' },
      select: {
        id: true,
        dosha: true,
        titulo: true,
        resumo: true,
        ativo: true,
        status: true,
        statusDoPendente: true,
        comentarioRevisao: true,
        atualizadoEm: true,
        autor: { select: { nome: true } },
      },
    });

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
    const linhas = await this.prisma.ayurvedaGuidance.findMany({
      where: { OR: [{ status: 'EM_REVISAO' }, { statusDoPendente: 'EM_REVISAO' }] },
      orderBy: { atualizadoEm: 'asc' },
      select: {
        id: true,
        titulo: true,
        dosha: true,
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
        dosha: (pendente?.dosha as string) ?? linha.dosha,
        temEdicaoPendente: pendente !== null,
      };
    });
  }

  async buscar(id: string, usuarioId: string, papel: Papel) {
    const orientacao = await this.linha(id);

    if (!this.podeVerTudo(papel) && orientacao.autorId !== usuarioId) {
      throw new ForbiddenException('Esta orientação é de outro professor');
    }

    const { rascunhoPendente, statusDoPendente, ...colunas } = orientacao;
    return {
      ...colunas,
      ...(comoFicha(rascunhoPendente) ?? {}),
      id: orientacao.id,
      status: statusVisivel(orientacao),
      temEdicaoPendente: statusDoPendente !== null,
    };
  }

  async criar(usuarioId: string, dados: OrientacaoDto) {
    const colunas = this.paraColunas(dados);

    for (let tentativa = 0; tentativa < TENTATIVAS_DE_ID; tentativa++) {
      try {
        return await this.prisma.ayurvedaGuidance.create({
          data: { id: await this.gerarId(), autorId: usuarioId, status: 'RASCUNHO', ...colunas },
          select: { id: true, titulo: true, status: true },
        });
      } catch (problema) {
        if (!ehIdRepetido(problema)) throw problema;
      }
    }

    throw new BadRequestException('Muita gente cadastrando ao mesmo tempo. Salve de novo');
  }

  async atualizar(id: string, usuarioId: string, papel: Papel, dados: OrientacaoDto) {
    await this.buscar(id, usuarioId, papel);
    const atual = await this.linha(id);

    // `ativo` é rodízio, não texto: tirar uma orientação do ar não é uma edição
    // que o master precise aprovar, e guardá-la no rascunho pendente deixaria a
    // orientação aparecendo para os alunos com a caixa desmarcada na ficha.
    const { ativo, ...editorial } = this.paraColunas(dados);
    const patch = patchDeEdicao(atual, editorial);

    await this.prisma.ayurvedaGuidance.update({
      where: { id },
      data: {
        ...(patch.dados as Prisma.AyurvedaGuidanceUpdateInput),
        ...(patch.nasColunas ? { rascunhoPendente: Prisma.DbNull } : {}),
        ativo: ativo as boolean,
      },
    });

    return { id, titulo: dados.titulo, status: statusVisivel({ ...atual, ...patch.dados }) };
  }

  async enviarParaRevisao(id: string, usuarioId: string, papel: Papel) {
    await this.buscar(id, usuarioId, papel);
    const orientacao = await this.linha(id);

    await this.prisma.ayurvedaGuidance.update({
      where: { id },
      data: patchDeRevisao(orientacao, 'Esta orientação') as Prisma.AyurvedaGuidanceUpdateInput,
    });

    return { id, status: 'EM_REVISAO' as const };
  }

  /** Só o master aprova, e nunca a própria orientação (ADM-06). */
  async aprovar(id: string, usuarioId: string) {
    const orientacao = await this.linha(id);
    if (orientacao.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar a sua orientação');
    }

    const { limparRascunho, ...patch } = patchDeAprovacao(orientacao);
    await this.prisma.ayurvedaGuidance.update({
      where: { id },
      data: {
        ...(patch as Prisma.AyurvedaGuidanceUpdateInput),
        ...(limparRascunho ? { rascunhoPendente: Prisma.DbNull } : {}),
      },
    });

    return { id, status: 'APROVADO' as const };
  }

  async devolver(id: string, usuarioId: string, comentario: string) {
    const orientacao = await this.linha(id);
    if (orientacao.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar a sua orientação');
    }

    await this.prisma.ayurvedaGuidance.update({
      where: { id },
      data: patchDeDevolucao(orientacao, comentario) as Prisma.AyurvedaGuidanceUpdateInput,
    });

    return { id, status: 'DEVOLVIDO' as const, comentarioRevisao: comentario };
  }

  /** A linha de verdade, sem a edição pendente por cima. */
  private async linha(id: string) {
    const orientacao = await this.prisma.ayurvedaGuidance.findUnique({ where: { id } });
    if (!orientacao) throw new NotFoundException('Orientação não encontrada');
    return orientacao;
  }

  /** Ids no formato do acervo: AYU-001, AYU-002... */
  private async gerarId(): Promise<string> {
    const existentes = await this.prisma.ayurvedaGuidance.findMany({
      where: { id: { startsWith: 'AYU-' } },
      select: { id: true },
    });

    return proximoId(
      'AYU-',
      existentes.map((linha) => linha.id),
    );
  }

  private paraColunas(dados: OrientacaoDto) {
    return {
      dosha: dados.dosha,
      titulo: dados.titulo.trim(),
      resumo: dados.resumo.trim(),
      tradicao: dados.tradicao.trim(),
      fisiologia: dados.fisiologia?.trim() || null,
      acoes: dados.acoes.map((acao) => acao.trim()),
      imagemUrl: dados.imagemUrl?.trim() || null,
      ativo: dados.ativo ?? true,
    };
  }
}
