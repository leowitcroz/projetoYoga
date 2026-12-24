import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RespostasOnboardingDto, RespostasSaudeDto } from '../auth/dto/registro.dto.js';
import { perfilParaBanco } from './perfil-para-banco.js';

@Injectable()
export class OnboardingService {
  constructor(private readonly prisma: PrismaService) {}

  /** ONB-08 — devolve o que já foi respondido, para retomar de onde parou. */
  async buscar(userId: string) {
    const perfil = await this.prisma.onboardingProfile.findUnique({ where: { userId } });
    return perfil ?? { userId, passoConcluido: 0 };
  }

  /** F2.12 — salva um bloco de respostas por vez. */
  async salvar(userId: string, respostas: RespostasOnboardingDto) {
    const dados = perfilParaBanco(respostas);

    return this.prisma.onboardingProfile.upsert({
      where: { userId },
      create: { userId, ...dados },
      update: { ...dados },
    });
  }

  /**
   * As condições já marcadas (EU-04).
   *
   * Mesma trava da escrita: sem consentimento ativo, nem ler. Devolver `[]`
   * para quem revogou seria dizer "você não tem nada marcado", que é uma
   * afirmação sobre a saúde da pessoa — e não é a nossa de fazer.
   */
  async buscarSaude(userId: string): Promise<{ condicoes: string[] }> {
    await this.exigirConsentimento(userId);

    const saude = await this.prisma.healthProfile.findUnique({ where: { userId } });
    return { condicoes: saude?.condicoes ?? [] };
  }

  /** F2.13 — saúde só entra com consentimento de saúde ativo (ONB-03). */
  async salvarSaude(userId: string, respostas: RespostasSaudeDto) {
    await this.exigirConsentimento(userId);

    await this.prisma.healthProfile.upsert({
      where: { userId },
      create: { userId, ...respostas },
      update: { ...respostas },
    });

    // Não devolvemos as condições: a resposta da API também não precisa carregá-las.
    return { salvo: true };
  }

  /**
   * Guarda as alergias (ONB-06, COZ-01).
   *
   * Marca `alergiasRespondido` mesmo quando a lista vem vazia: "não tenho
   * alergia" é uma resposta, e precisa ser distinguível de "ainda não
   * perguntei" — senão o app volta a perguntar para sempre, ou pior, trata
   * quem pulou como quem não tem alergia nenhuma.
   */
  async salvarAlergias(usuarioId: string, alergias: string[]) {
    await this.prisma.onboardingProfile.upsert({
      where: { userId: usuarioId },
      create: { userId: usuarioId, alergias, alergiasRespondido: true },
      update: { alergias, alergiasRespondido: true },
    });

    return { alergias, respondido: true };
  }

  /**
   * A trava do ONB-03, num lugar só.
   *
   * É a última linha entre o dado sensível e quem pede: ler e escrever usam
   * a mesma, e assim não há como uma das duas ficar para trás.
   */
  private async exigirConsentimento(userId: string): Promise<void> {
    const consentimento = await this.prisma.consent.findFirst({
      where: { userId, tipo: 'SAUDE', aceito: true },
      orderBy: { criadoEm: 'desc' },
    });

    if (!consentimento) {
      throw new ForbiddenException('É preciso consentir com o uso dos dados de saúde');
    }
  }
}
