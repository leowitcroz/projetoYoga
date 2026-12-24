import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CheckinSemanalAyurveda, SinalSemanal } from '@life/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { consentiuComSaude } from '../privacidade/consentimento-de-saude.js';
import { semanaDe } from './semana.js';
import type { CheckinSemanalDto } from './dto/checkin-semanal.dto.js';

/**
 * O check-in semanal de Ayurveda (AYV-02).
 *
 * É dado de saúde, com a mesma trava do passo 3 do cadastro: sem consentimento
 * ativo, nem ler nem gravar (ONB-03, PRIV-01). Apetite e intestino dizem
 * respeito ao corpo da pessoa tanto quanto uma condição marcada.
 */
@Injectable()
export class SemanalService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Grava a resposta da semana do `dia`.
   *
   * Regravar na mesma semana é permitido — corrigir uma resposta é legítimo —,
   * e é o `buscar` que resolve a outra metade do AYV-02: não *perguntar* de
   * novo a quem já respondeu.
   */
  async salvar(userId: string, dados: CheckinSemanalDto): Promise<CheckinSemanalAyurveda> {
    await this.exigirConsentimento(userId);

    const semana = semanaDe(dados.dia);
    const resposta = {
      apetite: dados.apetite,
      intestino: dados.intestino,
      sinais: dados.sinais,
    };

    const linha = await this.prisma.ayurvedaWeeklyCheckin.upsert({
      where: { userId_semana: { userId, semana } },
      create: { userId, semana, ...resposta },
      update: resposta,
    });

    return paraCheckinSemanal(linha);
  }

  /** O que a pessoa respondeu na semana do `dia` — e se já respondeu. */
  async buscar(
    userId: string,
    dia: string,
  ): Promise<{ respondido: boolean; checkin: CheckinSemanalAyurveda | null }> {
    await this.exigirConsentimento(userId);

    const linha = await this.doBanco(userId, dia);
    return { respondido: linha !== null, checkin: linha };
  }

  /**
   * O que o motor recebe — ou `null` quando não há consentimento.
   *
   * Aqui não lança: quem não consentiu continua recebendo recomendação, só que
   * sem esta camada (MOT-12). Lançar deixaria a Home sem resposta nenhuma.
   */
  async paraOMotor(userId: string, dia: string): Promise<CheckinSemanalAyurveda | null> {
    if (!(await consentiuComSaude(this.prisma, userId))) return null;

    return this.doBanco(userId, dia);
  }

  private async doBanco(userId: string, dia: string): Promise<CheckinSemanalAyurveda | null> {
    const linha = await this.prisma.ayurvedaWeeklyCheckin.findUnique({
      where: { userId_semana: { userId, semana: semanaDe(dia) } },
    });

    return linha ? paraCheckinSemanal(linha) : null;
  }

  private async exigirConsentimento(userId: string): Promise<void> {
    if (!(await consentiuComSaude(this.prisma, userId))) {
      throw new ForbiddenException('É preciso consentir com o uso dos dados de saúde');
    }
  }
}

/** A linha do banco como o motor e o app a querem. */
function paraCheckinSemanal(linha: {
  semana: string;
  apetite: string;
  intestino: string;
  sinais: string[];
}): CheckinSemanalAyurveda {
  return {
    semana: linha.semana,
    apetite: linha.apetite as CheckinSemanalAyurveda['apetite'],
    intestino: linha.intestino as CheckinSemanalAyurveda['intestino'],
    sinais: linha.sinais as SinalSemanal[],
  };
}
