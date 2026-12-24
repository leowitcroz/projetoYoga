import type { PrismaClient } from '../generated/prisma/client.js';
import { ENSINOS_DE_TESTE, RECEITAS_DE_TESTE } from './receitas-de-teste.js';
import { CATEGORIAS_PADRAO, OBJETIVOS_PADRAO } from './taxonomia-padrao.js';

/**
 * Põe a cozinha de teste no banco (COZ-01, COZ-02, COZ-04).
 *
 * Mora aqui, e não no seed, porque os testes de ponta a ponta precisam
 * exatamente das mesmas linhas. Enquanto eram duas cópias, mudar o formato da
 * receita quebrava os testes num lugar que ninguém lembrava de olhar.
 *
 * É repetível: roda duas vezes e o banco fica igual.
 */
export async function semearCozinha(prisma: PrismaClient) {
  await Promise.all([
    ...CATEGORIAS_PADRAO.map((categoria) =>
      prisma.recipeCategory.upsert({
        where: { slug: categoria.slug },
        create: categoria,
        update: { nome: categoria.nome, icone: categoria.icone, ordem: categoria.ordem },
      }),
    ),
    ...OBJETIVOS_PADRAO.map((objetivo) =>
      prisma.recipeObjective.upsert({
        where: { slug: objetivo.slug },
        create: objetivo,
        update: { nome: objetivo.nome, icone: objetivo.icone, ordem: objetivo.ordem },
      }),
    ),
  ]);

  const porSlug = new Map<string, string>(
    OBJETIVOS_PADRAO.map((objetivo) => [objetivo.slug, objetivo.id]),
  );
  const ligacoes: { recipeId: string; objectiveId: string }[] = [];

  await Promise.all([
    ...RECEITAS_DE_TESTE.map((receita) => {
      const { categoria, objetivos, ...dados } = receita;
      for (const slug of objetivos) {
        const objectiveId = porSlug.get(slug);
        if (objectiveId) ligacoes.push({ recipeId: receita.id, objectiveId });
      }

      // ADM-07: a receita de teste nasce aprovada. O default do banco é
      // rascunho, que é o certo para quem cadastra pelo painel — mas deixaria
      // a aba Cozinha vazia em todo ambiente semeado.
      const linha = {
        ...dados,
        status: 'APROVADO' as const,
        categoria: { connect: { slug: categoria } },
      };
      return prisma.recipe.upsert({ where: { id: receita.id }, create: linha, update: linha });
    }),
    ...ENSINOS_DE_TESTE.map((ensino) =>
      prisma.kitchenLesson.upsert({
        where: { id: ensino.id },
        create: ensino,
        update: ensino,
      }),
    ),
  ]);

  // As ligações são reescritas em bloco: uma consulta apaga as antigas e outra
  // grava as novas. Era uma consulta por objetivo de cada receita, e isso
  // sozinho levava a semeadura a passar de dez segundos nos testes.
  await prisma.recipeObjectiveLink.deleteMany({
    where: { recipeId: { in: RECEITAS_DE_TESTE.map((receita) => receita.id) } },
  });
  await prisma.recipeObjectiveLink.createMany({ data: ligacoes, skipDuplicates: true });
}
