import { CONFIG_V1 } from '@life/motor';
import type { Prisma, PrismaClient } from '../generated/prisma/client.js';

/**
 * Põe a v1 dos parâmetros do motor no banco (F2.2, ADM-08).
 *
 * Até aqui, o `EngineConfig` só existia como constante no código: o `F2.2`
 * estava marcado pronto no plano, mas não havia tabela nem linha, e o motor
 * usava sempre o `CONFIG_V1` compilado. Sem esta linha, o editor de pesos não
 * teria de onde partir nem o que versionar.
 *
 * Mora aqui, e não dentro do seed, porque os testes de ponta a ponta precisam
 * exatamente da mesma linha — a mesma razão da cozinha e do Ayurveda. É
 * repetível: roda duas vezes e o banco fica igual.
 */
export async function semearConfigDoMotor(prisma: PrismaClient): Promise<void> {
  const jaExiste = await prisma.engineConfigVersion.findUnique({ where: { versao: 'v1' } });
  if (jaExiste) return;

  // Ninguém vigente antes de criar: o índice único parcial recusa a segunda.
  await prisma.engineConfigVersion.updateMany({
    where: { vigente: true },
    data: { vigente: false },
  });

  await prisma.engineConfigVersion.create({
    data: {
      versao: CONFIG_V1.versao,
      // O EngineConfig é só dado, mas o Prisma pede o tipo dele para Json.
      config: CONFIG_V1 as unknown as Prisma.InputJsonValue,
      vigente: true,
    },
  });
}
