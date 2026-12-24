import { Injectable, NotFoundException } from '@nestjs/common';
import { ayurvedaHoje, sinaisAyurvedicos } from '@life/motor';
import { PrismaService } from '../prisma/prisma.service.js';
import { CheckinService } from '../checkin/checkin.service.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';
import { CHECKIN_NEUTRO, paraCheckin, paraContexto } from '../hoje/tradutor.js';
import { montarMeuAyurveda, type MeuAyurveda } from './meu-ayurveda.js';
import { SemanalService } from './semanal.service.js';

/** O que o cartão da tela precisa — sem a explicação inteira. */
const RESUMO_DA_ORIENTACAO = {
  id: true,
  dosha: true,
  titulo: true,
  resumo: true,
  imagemUrl: true,
} as const;

/**
 * "Ayurveda hoje" (AYV-03).
 *
 * Duas coisas moldam esta classe:
 *
 *  - **quem decide é a etapa 8 do motor, quando ela tem o que dizer.** O
 *    cartão "Ayurveda hoje" da Home aponta para a orientação que o motor
 *    escolheu pelos sinais do check-in (MOT-16); esta aba escolhia outra, por
 *    sorteio da constituição. No mesmo dia, as duas telas afirmavam leituras
 *    diferentes com a mesma frase. O sorteio abaixo continua sendo o chão para
 *    quem ainda não fez o check-in do dia — é por isso que ele não sumiu;
 *  - **o sorteio é preso ao par pessoa + dia.** Sortear a cada abertura faria
 *    a orientação trocar enquanto a pessoa lê a tela, o que não parece
 *    sorteio, parece defeito. O mesmo cuidado do "Aprenda hoje" (EDU-05);
 *  - **quem não tem perfil ayurvédico recebe conteúdo, não um vazio.** As
 *    orientações `geral` existem para isso. O passo 4 do cadastro é opcional,
 *    e uma aba que só funciona depois de respondê-lo seria uma aba quebrada
 *    para quem pulou.
 *
 * Dosha é dado de saúde: não aparece em log nenhum (PRIV-02), e nada aqui é
 * exposto em endpoint do painel (ADM-10).
 */
@Injectable()
export class AyurvedaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checkins: CheckinService,
    private readonly config: ConfigDoMotorService,
    private readonly semanal: SemanalService,
  ) {}

  /**
   * A orientação e a dica do dia.
   *
   * O dia vem do aparelho, e não do relógio do servidor, porque é o dia da
   * pessoa que decide o que é "hoje".
   */
  async hoje(usuarioId: string, dia: string) {
    const dosha = await this.doshaDe(usuarioId);
    const doshas = dosha ? [dosha, 'geral'] : ['geral'];

    const [doMotor, orientacoes, dicas] = await Promise.all([
      this.leituraDoMotor(usuarioId, dia),
      this.prisma.ayurvedaGuidance.findMany({
        where: { ativo: true, status: 'APROVADO', dosha: { in: doshas } },
        orderBy: { id: 'asc' },
        select: RESUMO_DA_ORIENTACAO,
      }),
      // A dica rápida não passa por aprovação: o ADM-07 fala de receitas e
      // orientações, e a dica é uma frase que o master escreve na própria
      // orientação. `ativo` basta para tirá-la do rodízio.
      this.prisma.ayurvedaTip.findMany({
        where: { ativo: true, dosha: { in: doshas } },
        orderBy: { id: 'asc' },
        select: { id: true, texto: true, icone: true },
      }),
    ]);

    // A orientação da etapa 8 pode ser de outro dosha que não a constituição —
    // os sinais de hoje é que mandam —, então ela é buscada pelo id, fora do
    // filtro por `doshas` acima.
    const escolhida = doMotor
      ? await this.prisma.ayurvedaGuidance.findFirst({
          where: { id: doMotor, ativo: true, status: 'APROVADO' },
          select: RESUMO_DA_ORIENTACAO,
        })
      : null;

    return {
      /** O app usa para dizer de onde veio a escolha, e para oferecer o passo 4. */
      dosha,
      // Sementes diferentes de propósito: com a mesma, orientação e dica
      // andariam sempre em par, e a pessoa veria as duas repetirem juntas.
      orientacao: escolhida ?? this.escolher(orientacoes, `${usuarioId}:${dia}:orientacao`),
      dica: this.escolher(dicas, `${usuarioId}:${dia}:dica`),
    };
  }

  /**
   * A leitura da etapa 8 do motor para o dia, ou `null` quando ela se cala.
   *
   * Cala-se sem check-in do dia e quando os sinais não chegam ao mínimo de
   * `sinaisParaConfiar` — AYU-002 proíbe afirmar uma leitura com um sinal só.
   * Nos dois casos a aba cai no sorteio estável, e não fica vazia.
   */
  private async leituraDoMotor(usuarioId: string, dia: string): Promise<string | null> {
    const checkin = await this.checkins.buscarDoDia(usuarioId, dia);
    if (!checkin) return null;

    const [perfil, orientacoes, config, ayurvedaSemanal] = await Promise.all([
      this.prisma.onboardingProfile.findUnique({ where: { userId: usuarioId } }),
      this.prisma.ayurvedaGuidance.findMany({
        where: { ativo: true, status: 'APROVADO' },
        select: { id: true, dosha: true },
      }),
      this.config.vigente(),
      // A aba e a Home leem o mesmo check-in semanal: ler um dos dois sem o
      // outro é como as duas telas divergiam antes do conserto do MOT-16.
      this.semanal.paraOMotor(usuarioId, dia),
    ]);

    const contexto = paraContexto({
      perfil,
      // A etapa 8 lê o check-in e a constituição, e nada mais: histórico e
      // condições de saúde não entram na conta dela. Carregar o perfil de
      // saúde aqui só faria dado sensível circular sem uso (PRIV-01).
      saude: null,
      checkin: paraCheckin(checkin),
      historico: [],
      ayurvedaSemanal,
    });

    // `sinais` vazio: a coluna não existe em `AyurvedaGuidance` — a mesma
    // lacuna documentada em `hoje/acervo.ts`. A confiança não depende dela.
    const leitura = ayurvedaHoje(
      contexto,
      orientacoes.map((item) => ({ ...item, sinais: [] })),
      config,
    );

    return leitura?.orientacaoId ?? null;
  }

  /**
   * "Meu Ayurveda" (AYV-01).
   *
   * A constituição declarada e a tendência de hoje, lado a lado e separadas.
   * Os sinais vêm do mesmo lugar da recomendação — o motor —, para a tela não
   * contar uma história e a Home, outra.
   */
  async meu(usuarioId: string, dia: string): Promise<MeuAyurveda> {
    const [perfil, checkin, semanal] = await Promise.all([
      this.prisma.onboardingProfile.findUnique({ where: { userId: usuarioId } }),
      this.checkins.buscarDoDia(usuarioId, dia),
      this.semanal.paraOMotor(usuarioId, dia),
    ]);

    const contexto = paraContexto({
      perfil,
      // Como na etapa 8: esta leitura não usa condição de saúde, e carregá-la
      // aqui só faria dado sensível circular sem uso (PRIV-01).
      saude: null,
      checkin: checkin ? paraCheckin(checkin) : CHECKIN_NEUTRO,
      historico: [],
      ayurvedaSemanal: semanal,
    });

    return montarMeuAyurveda({
      constituicao: perfil?.constituicao ?? null,
      sinais: sinaisAyurvedicos(contexto),
      respondidoNaSemana: semanal !== null,
    });
  }

  /** A explicação inteira, para a tela "Entenda por quê". */
  async orientacao(id: string) {
    const orientacao = await this.prisma.ayurvedaGuidance.findFirst({
      where: { id, ativo: true, status: 'APROVADO' },
      select: {
        ...RESUMO_DA_ORIENTACAO,
        tradicao: true,
        fisiologia: true,
        acoes: true,
      },
    });
    if (!orientacao) throw new NotFoundException('Orientação não encontrada');
    return orientacao;
  }

  /**
   * A constituição que a pessoa respondeu no passo 4 do cadastro (ONB-05).
   *
   * Vazio é resposta legítima: quem pulou o passo não tem dosha, e recebe o
   * conteúdo geral.
   */
  private async doshaDe(usuarioId: string): Promise<string | null> {
    const perfil = await this.prisma.onboardingProfile.findUnique({
      where: { userId: usuarioId },
      select: { constituicao: true },
    });
    return perfil?.constituicao ?? null;
  }

  private escolher<T>(itens: T[], semente: string): T | null {
    if (itens.length === 0) return null;
    return itens[this.sorteioEstavel(semente, itens.length)] ?? null;
  }

  /** Mesma semente, mesmo resultado — é o que prende o sorteio ao dia. */
  private sorteioEstavel(semente: string, tamanho: number): number {
    let valor = 0;
    for (const letra of semente) valor = (valor * 31 + letra.charCodeAt(0)) % 2147483647;
    return valor % tamanho;
  }
}
