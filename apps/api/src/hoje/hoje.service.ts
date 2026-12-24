import { Injectable, NotFoundException } from '@nestjs/common';
import { recomendarDia } from '@life/motor';
import type { Conteudo, PraticaRealizada, ResultadoDia } from '@life/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { CheckinService } from '../checkin/checkin.service.js';
import { paraCheckin, paraConteudo, paraContexto, type LinhaDeConteudo } from './tradutor.js';
import { montarAcervo } from './acervo.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';
import { SemanalService } from '../ayurveda/semanal.service.js';
import { consentiuComSaude } from '../privacidade/consentimento-de-saude.js';

/**
 * `GET /hoje` (F2.16, MOT-08): carrega o contexto, chama o motor, guarda a
 * recomendação com a auditoria e devolve o resultado.
 *
 * A decisão em si não mora aqui — mora no `@life/motor`. Este serviço só
 * busca os dados, traduz e registra.
 */
@Injectable()
export class HojeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checkins: CheckinService,
    private readonly config: ConfigDoMotorService,
    private readonly semanal: SemanalService,
  ) {}

  async recomendar(userId: string, dia: string, agora: Date): Promise<ResultadoDia> {
    const checkinDoDia = await this.checkins.buscarDoDia(userId, dia);
    if (!checkinDoDia) {
      // HOME-01: sem check-in, a Home não recomenda.
      throw new NotFoundException('Faça o check-in de hoje para receber a recomendação');
    }

    const [perfil, saude, catalogo, historico, diasComDor, acervo, ayurvedaSemanal] =
      await Promise.all([
        this.prisma.onboardingProfile.findUnique({ where: { userId } }),
        this.buscarSaude(userId),
        this.prisma.content.findMany({ where: { status: 'APROVADO' } }),
        this.buscarHistorico(userId, dia),
        this.checkins.diasSeguidosComDor(userId, dia),
        montarAcervo(this.prisma, userId),
        // AYV-02 — o check-in da semana deste dia, quando há consentimento.
        this.semanal.paraOMotor(userId, dia),
      ]);

    const contexto = paraContexto({
      perfil,
      saude,
      checkin: paraCheckin(checkinDoDia),
      historico,
      diasSeguidosComDor: diasComDor,
      ayurvedaSemanal,
    });

    const conteudos: Conteudo[] = (catalogo as unknown as LinhaDeConteudo[]).map(paraConteudo);

    // ADM-08: os pesos vêm da versão vigente no banco, não da constante
    // compilada. É o que faz a edição do painel valer para a recomendação
    // seguinte, e o que torna verdadeira a `versaoConfig` que registramos.
    const config = await this.config.vigente();

    // O `acervo` liga as etapas 7, 8 e 9 e a camada de jornada (MOT-15 a
    // MOT-19). Até a Fase 4 ele não era passado, e as quatro — construídas e
    // testadas na Fase 1 — não tinham chamador em produção: os cards
    // secundários do HOME-04 simplesmente não existiam na resposta.
    const resultado = recomendarDia(contexto, conteudos, {
      agora,
      config,
      acervo,
      // O dia é o do aparelho, e não o do relógio deste processo: o histórico
      // grava o fuso de quem pratica (CHK-02), e uma API em UTC chamaria de
      // ontem o que um aluno em BRT fez às 21h.
      dia,
      // HOME-06 — sem semente por pessoa, a base inteira recebe a mesma
      // sugestão de "Explore algo novo" no mesmo dia.
      semente: sementeDe(userId),
    });

    await this.registrar(userId, dia, resultado);
    return resultado;
  }

  /**
   * Saúde só é lida com consentimento ativo (PRIV-01). Sem ele, devolvemos
   * `null` e o motor entra em modo conservador (MOT-12).
   */
  private async buscarSaude(userId: string): Promise<{ condicoes: string[] } | null> {
    if (!(await consentiuComSaude(this.prisma, userId))) return null;

    const saude = await this.prisma.healthProfile.findUnique({ where: { userId } });
    return saude ? { condicoes: saude.condicoes } : null;
  }

  /**
   * O que a pessoa praticou nos últimos dias, para os modificadores de
   * repetição e continuidade (MOT-07).
   *
   * Vem dos eventos de conclusão (F2.18): recomendar não é praticar, e só o
   * que foi feito deve contar como repetição.
   */
  private async buscarHistorico(userId: string, dia: string): Promise<PraticaRealizada[]> {
    const concluidas = await this.prisma.practiceEvent.findMany({
      where: { userId, tipo: 'CONCLUIDA', dia: { lte: dia } },
      orderBy: { dia: 'desc' },
      take: 30,
      select: { conteudoId: true, dia: true },
    });

    const ids = concluidas.map((item) => item.conteudoId);
    const conteudos = await this.prisma.content.findMany({
      where: { id: { in: ids } },
      select: { id: true, trilhaId: true, ordemTrilha: true },
    });

    return concluidas.map((item) => {
      const conteudo = conteudos.find((c) => c.id === item.conteudoId);
      return {
        conteudoId: item.conteudoId,
        dia: item.dia,
        trilhaId: conteudo?.trilhaId ?? undefined,
        ordemTrilha: conteudo?.ordemTrilha ?? undefined,
      };
    });
  }

  /** MOT-10: toda recomendação fica registrada com a auditoria completa. */
  private async registrar(userId: string, dia: string, resultado: ResultadoDia): Promise<void> {
    await this.prisma.recommendation.create({
      data: {
        userId,
        dia,
        principalId: resultado.principal?.conteudo.id ?? null,
        alternativaId: resultado.alternativa?.conteudo.id ?? null,
        estadoFuncional: resultado.estadoFuncional,
        versaoConfig: resultado.auditoria.versaoConfig,
        auditoria: JSON.parse(JSON.stringify(resultado.auditoria)) as object,
      },
    });
  }
}

/**
 * Um número estável a partir do id da pessoa (djb2).
 *
 * Serve só para a descoberta do dia variar entre pessoas (HOME-06). Não é
 * identificador nem segredo: é semente de sorteio determinístico, e o motor
 * não precisa — nem deve — saber de quem é.
 */
function sementeDe(userId: string): number {
  let numero = 5381;
  for (let i = 0; i < userId.length; i += 1) {
    numero = (numero * 33) ^ userId.charCodeAt(i);
  }
  return Math.abs(numero);
}
