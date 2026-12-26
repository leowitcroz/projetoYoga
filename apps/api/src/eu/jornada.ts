import { Injectable } from '@nestjs/common';
import { observarJornada } from '@life/motor';
import type { MinhaJornada } from '@life/shared';

import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';
import { paraHistorico } from '../hoje/historico.js';

/**
 * "Minha jornada" (EU-02).
 *
 * Monta o mesmo histórico que a recomendação usa (F6.3) e pede ao motor o que
 * ele observa nele. Nenhuma frase nasce aqui: a resposta são observações, e
 * quem as escreve é a tela.
 *
 * Nada do que sai daqui é dado de saúde — são práticas feitas, duração e
 * horário, nunca o que a pessoa relatou sobre dor, humor ou condições
 * (PRIV-02).
 */
@Injectable()
export class JornadaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigDoMotorService,
  ) {}

  async observar(userId: string, dia: string): Promise<MinhaJornada> {
    const { aprendizado } = await this.config.vigente();

    const eventos = await this.prisma.practiceEvent.findMany({
      where: { userId, tipo: { in: ['CONCLUIDA', 'REPETIDA'] }, dia: { lte: dia } },
      orderBy: { dia: 'desc' },
      take: aprendizado.historicoMaximo,
      select: {
        conteudoId: true,
        dia: true,
        hora: true,
        tipo: true,
        gostou: true,
        intensidadePercebida: true,
        comparacao: true,
        criadoEm: true,
      },
    });

    const praticas = await this.prisma.content.findMany({
      where: { id: { in: eventos.map((item) => item.conteudoId) } },
      select: {
        id: true,
        trilhaId: true,
        ordemTrilha: true,
        duracaoMin: true,
        modalidade: true,
        professor: true,
        caracteristicas: true,
      },
    });

    // O mínimo é o mesmo das regras de aprendizado que pedem cinco: abaixo
    // disso não há padrão, e inventar um a partir de duas práticas seria dizer
    // à pessoa algo sobre ela que os dados não sustentam.
    const observacoes = observarJornada(
      paraHistorico(eventos, praticas),
      dia,
      aprendizado.ocorrenciasMinimas['APR-001'],
    );

    return { observacoes };
  }
}
