import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { montarExportacao, type DadosDoTitular } from './exportacao.js';
import { VERSAO_POLITICA } from './versao-da-politica.js';

/** Quanto tempo o registro de acesso fica guardado (PRIV-03). */
const MESES_DE_REGISTRO = 6;

/** De quanto em quanto tempo a faxina roda. */
const INTERVALO_DA_FAXINA = 24 * 60 * 60 * 1000;

/**
 * Limpezas que a LGPD manda fazer sozinho (PRIV-03, AUTH-07).
 *
 * Guardar dado além do necessário é tão problema quanto não guardar o que a
 * lei pede. Por isso a faxina é automática: ninguém precisa lembrar.
 */
@Injectable()
export class PrivacidadeService implements OnModuleInit {
  private readonly log = new Logger(PrivacidadeService.name);
  private relogio?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    void this.apagarRegistrosVencidos();

    this.relogio = setInterval(() => {
      void this.apagarRegistrosVencidos();
    }, INTERVALO_DA_FAXINA);

    // Sem unref, o processo não encerra sozinho — e os testes ficariam presos.
    this.relogio.unref?.();
  }

  /** PRIV-03 — registro de acesso com mais de 6 meses vai embora. */
  async apagarRegistrosVencidos(agora: Date = new Date()): Promise<number> {
    const limite = new Date(agora);
    limite.setMonth(limite.getMonth() - MESES_DE_REGISTRO);

    try {
      const { count } = await this.prisma.accessLog.deleteMany({
        where: { criadoEm: { lt: limite } },
      });
      if (count > 0) this.log.log(`Faxina: ${count} registros de acesso vencidos apagados.`);
      return count;
    } catch (erro) {
      this.log.warn(`Faxina falhou: ${(erro as Error).message}`);
      return 0;
    }
  }

  /**
   * EU-05 — "baixar meus dados".
   *
   * Lê tudo o que é do titular e entrega a `montarExportacao`, que decide o
   * que sai. A decisão de incluir ou não a saúde é dela, não daqui: assim a
   * regra tem teste sem banco.
   */
  async exportar(userId: string): Promise<DadosDoTitular> {
    const [
      conta,
      perfil,
      saude,
      ayurvedaSemanal,
      consentimentoDeSaude,
      consentimentos,
      checkins,
      praticas,
      aulas,
      receitas,
      anotacoes,
    ] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          nome: true,
          email: true,
          telefone: true,
          criadoEm: true,
          emailVerificadoEm: true,
        },
      }),
      this.prisma.onboardingProfile.findUnique({ where: { userId } }),
      this.prisma.healthProfile.findUnique({ where: { userId } }),
      this.prisma.ayurvedaWeeklyCheckin.findMany({ where: { userId }, orderBy: { semana: 'asc' } }),
      this.prisma.consent.findFirst({
        where: { userId, tipo: 'SAUDE' },
        orderBy: { criadoEm: 'desc' },
      }),
      this.prisma.consent.findMany({ where: { userId }, orderBy: { criadoEm: 'asc' } }),
      this.prisma.dailyCheckin.findMany({ where: { userId }, orderBy: { dia: 'asc' } }),
      this.prisma.practiceEvent.findMany({ where: { userId }, orderBy: { dia: 'asc' } }),
      this.prisma.lessonEvent.findMany({ where: { userId } }),
      this.prisma.savedRecipe.findMany({ where: { userId } }),
      // P-06 — o texto que a pessoa escreveu é dela, e a política já promete
      // entregá-lo.
      this.prisma.note.findMany({
        where: { userId },
        select: { dia: true, conteudoId: true, texto: true, criadoEm: true },
        orderBy: { dia: 'asc' },
      }),
    ]);

    return montarExportacao({
      conta,
      perfil,
      condicoes: saude?.condicoes ?? [],
      ayurvedaSemanal: ayurvedaSemanal as unknown as Record<string, unknown>[],
      consentimentoDeSaude: consentimentoDeSaude?.aceito === true,
      consentimentos,
      checkins: checkins as unknown as Record<string, unknown>[],
      praticas: praticas as unknown as Record<string, unknown>[],
      aulas: aulas as unknown as Record<string, unknown>[],
      receitasSalvas: receitas as unknown as Record<string, unknown>[],
      anotacoes: anotacoes as unknown as Record<string, unknown>[],
      versaoDaPolitica: VERSAO_POLITICA,
      geradoEm: new Date(),
    });
  }

  /**
   * EU-05 — apagar os dados de saúde e revogar o consentimento.
   *
   * Três movimentos, e os três importam:
   *
   *  - o `HealthProfile` vai embora;
   *  - as alergias e a leitura ayurvédica do `OnboardingProfile` também —
   *    elas moram lá por acidente de modelagem, mas são saúde, e deixá-las
   *    seria apagar pela metade;
   *  - nasce uma linha de consentimento recusado. **A linha antiga não é
   *    apagada**: o PRIV-01 pede o histórico de aceite *e* de revogação.
   *
   * A conta continua existindo, e o motor passa a recomendar em modo
   * conservador (MOT-12) — que é o que ele faz para quem nunca consentiu.
   */
  async apagarDadosDeSaude(userId: string): Promise<void> {
    await this.prisma.healthProfile.deleteMany({ where: { userId } });
    // AYV-02: apetite e intestino dizem do corpo da pessoa tanto quanto uma
    // condição marcada. Deixá-los para trás seria apagar pela metade.
    await this.prisma.ayurvedaWeeklyCheckin.deleteMany({ where: { userId } });
    await this.prisma.onboardingProfile.updateMany({
      where: { userId },
      data: { alergias: [], alergiasRespondido: false, constituicao: null, estadoAtual: null },
    });
    await this.prisma.consent.create({
      data: { userId, tipo: 'SAUDE', aceito: false, versao: VERSAO_POLITICA },
    });

    // Sem id, sem condição, sem nada: o log diz que aconteceu, não de quem.
    this.log.log('Dados de saúde apagados a pedido da pessoa (EU-05).');
  }

  /**
   * AUTH-07 — excluir a conta.
   *
   * Apaga tudo o que é da pessoa; do registro de acesso sobra só a linha sem
   * dono, que é o que a lei manda guardar. Perfil, saúde, check-ins,
   * recomendações, consentimentos e sessões vão junto, por cascade.
   *
   * Conteúdo publicado por um professor não é apagado: ele é do catálogo, e
   * some o vínculo com o autor (onDelete: SetNull).
   */
  async excluirConta(userId: string): Promise<void> {
    await this.prisma.accessLog.updateMany({ where: { userId }, data: { userId: null } });
    await this.prisma.user.delete({ where: { id: userId } });
    this.log.log('Conta excluída a pedido da pessoa (AUTH-07).');
  }
}
