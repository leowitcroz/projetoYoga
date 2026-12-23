import { CATALOGO_DE_TESTE } from '@life/motor';
import { paraLinha } from './../src/hoje/tradutor.js';
import type { PrismaService } from './../src/prisma/prisma.service.js';

/**
 * Põe o catálogo do motor no banco, para os testes ponta a ponta.
 *
 * As trilhas vêm **antes** dos conteúdos de propósito: duas práticas do
 * catálogo trazem `trilhaId`, e `Content.trilhaId` tem chave estrangeira para
 * `Track`. Num banco que já rodou o seed as trilhas existem e a ordem não
 * aparece; num banco recém-criado — o da CI — gravar o conteúdo primeiro
 * estoura `Content_trilhaId_fkey`. Por isso isto é uma função só, e não um
 * bloco copiado em cada arquivo de teste.
 */
export async function semearCatalogo(prisma: PrismaService): Promise<void> {
  const aulasPorTrilha = new Map<string, number>();
  for (const conteudo of CATALOGO_DE_TESTE) {
    if (conteudo.trilhaId) {
      aulasPorTrilha.set(conteudo.trilhaId, (aulasPorTrilha.get(conteudo.trilhaId) ?? 0) + 1);
    }
  }

  for (const [id, totalAulas] of aulasPorTrilha) {
    await prisma.track.upsert({
      where: { id },
      create: { id, nome: id, totalAulas },
      update: { totalAulas },
    });
  }

  for (const conteudo of CATALOGO_DE_TESTE) {
    const linha = paraLinha(conteudo);
    await prisma.content.upsert({ where: { id: linha.id }, create: linha, update: linha });
  }
}
