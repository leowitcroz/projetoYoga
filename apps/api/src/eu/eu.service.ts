import { Injectable } from '@nestjs/common';
import type { MeuProgresso } from '@life/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';
import { calcularProgresso } from './progresso.js';
import { cabeRevisao } from './revisao-de-objetivo.js';

/**
 * A área "Eu" (EU-01).
 *
 * Busca e traduz; a conta mora em `progresso.ts`, que roda sem banco.
 *
 * **Nada aqui lê dado de saúde.** O progresso é o que a pessoa fez, e o que
 * ela tem fica em outra tabela, atrás do consentimento (PRIV-01, PRIV-02).
 */
@Injectable()
export class EuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigDoMotorService,
  ) {}

  async progresso(userId: string, dia: string): Promise<MeuProgresso> {
    const [eventos, aulas, receitas, perfil, config] = await Promise.all([
      // A conclusão é o que conta como prática feita (MOT-07): recomendar não
      // é praticar, e os outros tipos de evento não dizem que houve prática.
      this.prisma.practiceEvent.findMany({
        where: { userId, tipo: 'CONCLUIDA', dia: { lte: dia } },
        select: { conteudoId: true, dia: true },
      }),
      this.prisma.lessonEvent.count({ where: { userId } }),
      this.prisma.savedRecipe.count({ where: { userId } }),
      this.prisma.onboardingProfile.findUnique({
        where: { userId },
        select: {
          frequenciaDesejada: true,
          objetivoPrincipal: true,
          objetivoRevisadoEm: true,
          criadoEm: true,
        },
      }),
      this.config.vigente(),
    ]);

    const duracoes = await this.duracoesDe(eventos.map((evento) => evento.conteudoId));

    const progresso = calcularProgresso(
      {
        eventos: eventos.map((evento) => ({
          dia: evento.dia,
          // Prática que saiu do catálogo não some do histórico de quem a fez;
          // o que se perde é a duração dela, não a prática.
          duracaoMin: duracoes.get(evento.conteudoId) ?? 0,
        })),
        aulas,
        receitas,
        frequenciaDesejada: perfil?.frequenciaDesejada ?? null,
      },
      dia,
      config.jornada.sessoesPadrao,
    );

    return { ...progresso, revisaoDeObjetivo: this.revisaoPendente(perfil, dia) };
  }

  /**
   * EU-03 — a pergunta de revisão, quando é hora.
   *
   * Vem junto do progresso em vez de numa rota própria: a resposta é
   * `undefined` na quase totalidade dos dias, e um pedido de rede a mais por
   * abertura de app para quase sempre não dizer nada é desperdício.
   */
  private revisaoPendente(
    perfil: {
      objetivoPrincipal: string | null;
      objetivoRevisadoEm: Date | null;
      criadoEm: Date;
    } | null,
    dia: string,
  ): { objetivo: string } | undefined {
    if (!perfil?.objetivoPrincipal) return undefined;

    const cabe = cabeRevisao(
      {
        criadoEm: emDia(perfil.criadoEm),
        objetivoRevisadoEm: perfil.objetivoRevisadoEm ? emDia(perfil.objetivoRevisadoEm) : null,
      },
      dia,
    );

    return cabe ? { objetivo: perfil.objetivoPrincipal } : undefined;
  }

  /** EU-03 — a pessoa respondeu. O relógio recomeça, mantendo ou ajustando. */
  async registrarRevisao(userId: string, manter: boolean): Promise<RespostaDaRevisao> {
    await this.prisma.onboardingProfile.updateMany({
      where: { userId },
      data: { objetivoRevisadoEm: new Date() },
    });

    return manter ? { revisado: true } : { revisado: true, irPara: '/tabs/eu/editar' };
  }

  private async duracoesDe(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();

    const conteudos = await this.prisma.content.findMany({
      where: { id: { in: [...new Set(ids)] } },
      select: { id: true, duracaoMin: true },
    });

    return new Map(conteudos.map((conteudo) => [conteudo.id, conteudo.duracaoMin]));
  }
}

/** O que a rota de revisão devolve: para onde ir, quando a pessoa quer ajustar. */
export interface RespostaDaRevisao {
  revisado: true;
  irPara?: string;
}

/** A data como o dia do calendário em UTC, para comparar com o dia do aparelho. */
function emDia(data: Date): string {
  return data.toISOString().slice(0, 10);
}
