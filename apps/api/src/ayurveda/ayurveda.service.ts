import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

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
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A orientação e a dica do dia.
   *
   * O dia vem do aparelho, e não do relógio do servidor, porque é o dia da
   * pessoa que decide o que é "hoje".
   */
  async hoje(usuarioId: string, dia: string) {
    const dosha = await this.doshaDe(usuarioId);
    const doshas = dosha ? [dosha, 'geral'] : ['geral'];

    const [orientacoes, dicas] = await Promise.all([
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

    return {
      /** O app usa para dizer de onde veio a escolha, e para oferecer o passo 4. */
      dosha,
      // Sementes diferentes de propósito: com a mesma, orientação e dica
      // andariam sempre em par, e a pessoa veria as duas repetirem juntas.
      orientacao: this.escolher(orientacoes, `${usuarioId}:${dia}:orientacao`),
      dica: this.escolher(dicas, `${usuarioId}:${dia}:dica`),
    };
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
