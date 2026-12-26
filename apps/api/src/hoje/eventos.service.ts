import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { EventoDto, FeedbackDto } from './dto/evento.dto.js';

/**
 * Eventos de uso e feedback pós-prática (F2.18).
 *
 * São duas coisas em uma: o que alimenta o histórico do motor (MOT-07) e o
 * que, na Fase 6, vira aprendizado (MOT-20). Por enquanto registramos com
 * cuidado e usamos só o histórico.
 */
@Injectable()
export class EventosService {
  constructor(private readonly prisma: PrismaService) {}

  async registrar(userId: string, conteudoId: string, dados: EventoDto) {
    await this.confirmarQueExiste(conteudoId);

    // Concluir é um fato do dia, não uma contagem: a mesma prática concluída
    // de novo no mesmo dia é o mesmo evento. A tela de feedback grava a
    // conclusão antes de enviar o feedback e deixa o botão funcionando quando
    // o envio falha — duas tentativas não podem virar duas práticas, porque
    // `sessoesFeitasNaSemana` (JOR-002) conta linhas e o histórico do motor
    // (MOT-07) guarda só as 30 mais recentes. Quem praticou de novo de
    // verdade manda `REPETIDA`, que é o evento que o PRA-06 reserva para isso.
    if (dados.tipo === 'CONCLUIDA') {
      const jaConcluida = await this.prisma.practiceEvent.findFirst({
        where: { userId, conteudoId, dia: dados.dia, tipo: 'CONCLUIDA' },
        select: { id: true, tipo: true, dia: true, segundosAssistidos: true },
      });
      // Devolve o que já existe sem tocar nas colunas: um reenvio não pode
      // apagar o feedback que a pessoa já deu.
      if (jaConcluida) return jaConcluida;
    }

    const evento = await this.prisma.practiceEvent.create({
      data: {
        userId,
        conteudoId,
        dia: dados.dia,
        hora: dados.hora ?? null,
        tipo: dados.tipo as never,
        // Só a interrupção carrega tempo: nos outros tipos a prática foi
        // inteira, e a duração já está no catálogo (PRA-06).
        segundosAssistidos:
          dados.tipo === 'INTERROMPIDA' ? (dados.segundosAssistidos ?? null) : null,
      },
      select: { id: true, tipo: true, dia: true, segundosAssistidos: true },
    });

    return evento;
  }

  /**
   * O feedback vem depois da prática e se prende ao evento de conclusão: sem
   * ter concluído, não há o que avaliar.
   */
  async avaliar(userId: string, conteudoId: string, dados: FeedbackDto) {
    const conclusao = await this.prisma.practiceEvent.findFirst({
      where: { userId, conteudoId, tipo: 'CONCLUIDA', dia: dados.dia },
      orderBy: { criadoEm: 'desc' },
    });

    if (!conclusao) {
      throw new BadRequestException('Marque a prática como concluída antes de avaliá-la');
    }

    return this.prisma.practiceEvent.update({
      where: { id: conclusao.id },
      // O feedback atualiza o evento de conclusão em vez de criar um segundo:
      // dois eventos onde houve uma prática contariam duas no histórico do
      // motor (MOT-07). Por isso também `?? null` em vez de omitir — quem
      // avalia de novo e deixa um campo em branco está apagando a resposta
      // anterior, não mantendo-a.
      data: {
        gostou: dados.gostou ?? null,
        intensidadePercebida: dados.intensidadePercebida ?? null,
        comparacao: dados.comparacao ?? null,
      },
      select: { id: true, gostou: true, intensidadePercebida: true, comparacao: true },
    });
  }

  /** CTX-004 — a Home muda depois que a pessoa pratica. */
  async concluiuHoje(userId: string, dia: string): Promise<boolean> {
    const quantos = await this.prisma.practiceEvent.count({
      where: { userId, dia, tipo: 'CONCLUIDA' },
    });
    return quantos > 0;
  }

  private async confirmarQueExiste(conteudoId: string): Promise<void> {
    const existe = await this.prisma.content.findUnique({
      where: { id: conteudoId },
      select: { id: true },
    });
    if (!existe) throw new NotFoundException('Prática não encontrada');
  }
}
