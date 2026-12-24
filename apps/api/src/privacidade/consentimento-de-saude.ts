import type { PrismaService } from '../prisma/prisma.service.js';

/**
 * A pessoa consente, **agora**, com o uso dos dados de saúde (PRIV-01)?
 *
 * Vale o último registro, aceito ou não. Procurar direto pelo `aceito: true`
 * mais recente — como três serviços faziam — encontra o consentimento do
 * cadastro mesmo depois de a pessoa ter revogado em "Apagar meus dados de
 * saúde", porque a revogação é uma linha nova com `aceito: false` e o filtro
 * a pulava. O histórico fica (é ele que prova o aceite e a retirada); quem
 * decide é a última linha.
 */
export async function consentiuComSaude(prisma: PrismaService, userId: string): Promise<boolean> {
  const ultimo = await prisma.consent.findFirst({
    where: { userId, tipo: 'SAUDE' },
    orderBy: { criadoEm: 'desc' },
  });

  return ultimo?.aceito === true;
}
