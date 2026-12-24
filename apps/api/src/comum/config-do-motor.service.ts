import { Injectable } from '@nestjs/common';
import { CONFIG_V1, lerConfig, type EngineConfig } from '@life/motor';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * A configuração do motor que está valendo agora (ADM-08).
 *
 * Mora em `comum/` porque os dois lados precisam dela: o painel escreve, o
 * `/hoje` lê. Importar um serviço do painel dentro do `hoje` inverteria a
 * dependência — o app passaria a depender da área de quem cataloga.
 */
@Injectable()
export class ConfigDoMotorService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A versão vigente, já completada pelo `lerConfig`.
   *
   * Sem linha no banco — ambiente que nunca rodou o seed — cai na `CONFIG_V1`
   * compilada. É melhor recomendar com a configuração padrão do que não
   * recomendar; e a `versaoConfig` gravada na recomendação dirá `v1`, que é a
   * verdade do que foi usado.
   */
  async vigente(): Promise<EngineConfig> {
    const linha = await this.prisma.engineConfigVersion.findFirst({ where: { vigente: true } });
    if (!linha) return CONFIG_V1;

    return lerConfig(linha.config);
  }
}
