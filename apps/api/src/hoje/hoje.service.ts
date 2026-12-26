import { Injectable, NotFoundException } from '@nestjs/common';
import { recomendarDia, type ConfigAprendizado } from '@life/motor';
import type { Conteudo, PraticaRealizada, ResultadoDia } from '@life/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { CheckinService } from '../checkin/checkin.service.js';
import { paraCheckin, paraConteudo, paraContexto, type LinhaDeConteudo } from './tradutor.js';
import { montarAcervo } from './acervo.js';
import { paraHistorico } from './historico.js';

/**
 * A data de `quantos` dias antes de `dia`, no formato AAAA-MM-DD.
 *
 * Em UTC e a partir do texto, como o resto do projeto: `dia` foi gravado pelo
 * aparelho de quem praticou (CHK-02), e passar pelo fuso deste processo
 * deslocaria a janela em um dia para metade do Brasil.
 */
function diasAntes(dia: string, quantos: number): string {
  const [ano, mes, data] = dia.split('-').map(Number);
  const base = Date.UTC(ano ?? 1970, (mes ?? 1) - 1, data ?? 1) - quantos * 86_400_000;
  return new Date(base).toISOString().slice(0, 10);
}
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

    // ADM-08: os pesos vêm da versão vigente no banco, não da constante
    // compilada. É o que faz a edição do painel valer para a recomendação
    // seguinte, e o que torna verdadeira a `versaoConfig` que registramos.
    //
    // Lido antes do resto porque o histórico depende dele: quantas práticas
    // buscar e de quantos dias atrás são números da seção de aprendizado.
    const config = await this.config.vigente();

    const [perfil, saude, catalogo, historico, diasComDor, acervo, ayurvedaSemanal] =
      await Promise.all([
        this.prisma.onboardingProfile.findUnique({ where: { userId } }),
        this.buscarSaude(userId),
        this.prisma.content.findMany({ where: { status: 'APROVADO' } }),
        this.buscarHistorico(userId, dia, config.aprendizado),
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
  private async buscarHistorico(
    userId: string,
    dia: string,
    aprendizado: ConfigAprendizado,
  ): Promise<PraticaRealizada[]> {
    // F6.3 — o histórico deixou de ser só conclusões.
    //
    // `INTERROMPIDA` entra porque o APR-002 aprende justamente com o que a
    // pessoa não terminou, e `REPETIDA` porque o PRA-06 reserva esse tipo a
    // quem praticou de novo de propósito. Quem conta sessão feita filtra por
    // conclusão do lado do motor (`foiConcluida`): a meta semanal do JOR-002
    // e o freio de repetição não podem crescer com quem desistiu no meio.
    const eventos = await this.prisma.practiceEvent.findMany({
      where: {
        userId,
        tipo: { in: ['CONCLUIDA', 'INTERROMPIDA', 'REPETIDA'] },
        dia: { lte: dia, gte: diasAntes(dia, aprendizado.janelaMedia) },
      },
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

    return paraHistorico(eventos, praticas);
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
