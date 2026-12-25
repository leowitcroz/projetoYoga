import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AnotacaoDto } from './dto/anotacao.dto.js';

/** Uma anotação como a tela a recebe. */
export interface Anotacao {
  id: string;
  dia: string;
  conteudoId: string | null;
  texto: string;
  atualizadoEm: Date;
}

/**
 * "Minhas anotações" (P-06).
 *
 * Duas regras moldam este arquivo:
 *
 *  - **a nota é de quem escreveu.** Toda consulta filtra por `userId`, e
 *    editar ou apagar a nota de outra pessoa devolve 404, não 403: dizer
 *    "existe, mas não é sua" já conta que ela existe (PRIV-02);
 *  - **o texto não vai para log nenhum.** A pessoa escreve o que quiser,
 *    inclusive sobre o corpo e sobre a saúde dela, e um log com isso seria o
 *    vazamento que a seção de privacidade do plano proíbe.
 */
@Injectable()
export class AnotacoesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(userId: string, conteudoId?: string): Promise<Anotacao[]> {
    return this.prisma.note.findMany({
      where: { userId, ...(conteudoId ? { conteudoId } : {}) },
      select: { id: true, dia: true, conteudoId: true, texto: true, atualizadoEm: true },
      orderBy: [{ dia: 'desc' }, { atualizadoEm: 'desc' }],
    });
  }

  /**
   * Escreve ou reescreve.
   *
   * O `updateMany` com `userId` no `where` é o que impede a edição da nota
   * alheia: um `update` por `id` encontraria a nota de qualquer pessoa.
   */
  async salvar(userId: string, dados: AnotacaoDto): Promise<Anotacao> {
    if (dados.id) {
      const { count } = await this.prisma.note.updateMany({
        where: { id: dados.id, userId },
        data: { dia: dados.dia, conteudoId: dados.conteudoId ?? null, texto: dados.texto },
      });
      if (count === 0) throw new NotFoundException('Anotação não encontrada');

      return this.buscar(userId, dados.id);
    }

    return this.prisma.note.create({
      data: {
        userId,
        dia: dados.dia,
        conteudoId: dados.conteudoId ?? null,
        texto: dados.texto,
      },
      select: { id: true, dia: true, conteudoId: true, texto: true, atualizadoEm: true },
    });
  }

  async apagar(userId: string, id: string): Promise<{ apagada: true }> {
    const { count } = await this.prisma.note.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Anotação não encontrada');

    return { apagada: true };
  }

  private async buscar(userId: string, id: string): Promise<Anotacao> {
    const nota = await this.prisma.note.findFirst({
      where: { id, userId },
      select: { id: true, dia: true, conteudoId: true, texto: true, atualizadoEm: true },
    });
    if (!nota) throw new NotFoundException('Anotação não encontrada');

    return nota;
  }
}
