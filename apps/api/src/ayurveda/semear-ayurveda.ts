import type { PrismaClient } from '../generated/prisma/client.js';
import { DICAS_DE_TESTE, ORIENTACOES_DE_TESTE } from './conteudo-de-teste.js';

/**
 * Põe o conteúdo de "Ayurveda hoje" no banco (AYV-03).
 *
 * Mora aqui, e não dentro do seed, porque os testes de ponta a ponta precisam
 * exatamente das mesmas linhas — a mesma razão da cozinha. É repetível: roda
 * duas vezes e o banco fica igual.
 */
export async function semearAyurveda(prisma: PrismaClient) {
  await Promise.all([
    ...ORIENTACOES_DE_TESTE.map(({ fisiologia, ...dados }) => {
      // ADM-07: mesma razão da cozinha — o default do banco é rascunho.
      const linha = { ...dados, fisiologia: fisiologia ?? null, status: 'APROVADO' as const };
      return prisma.ayurvedaGuidance.upsert({
        where: { id: dados.id },
        create: linha,
        update: linha,
      });
    }),
    ...DICAS_DE_TESTE.map(({ icone, ...dados }) => {
      const linha = { ...dados, icone: icone ?? null };
      return prisma.ayurvedaTip.upsert({
        where: { id: dados.id },
        create: linha,
        update: linha,
      });
    }),
  ]);
}
