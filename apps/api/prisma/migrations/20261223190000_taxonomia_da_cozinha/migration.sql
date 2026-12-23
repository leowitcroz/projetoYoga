-- Categoria e objetivo deixam de ser texto solto na receita e viram tabela,
-- para o master poder criar novos sem ninguém mexer no código.
--
-- A ordem aqui importa: as tabelas e as linhas padrão nascem primeiro, as
-- receitas são religadas a elas, e só então as colunas antigas caem. Invertido,
-- a chave estrangeira recusaria a migração ou as 18 receitas perderiam a
-- categoria.

-- CreateTable
CREATE TABLE "RecipeCategory" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icone" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipeCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RecipeObjective" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icone" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipeObjective_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RecipeObjectiveLink" (
    "recipeId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,

    CONSTRAINT "RecipeObjectiveLink_pkey" PRIMARY KEY ("recipeId","objectiveId")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecipeCategory_slug_key" ON "RecipeCategory"("slug");
CREATE UNIQUE INDEX "RecipeObjective_slug_key" ON "RecipeObjective"("slug");
CREATE INDEX "RecipeCategory_ativo_ordem_idx" ON "RecipeCategory"("ativo", "ordem");
CREATE INDEX "RecipeObjective_ativo_ordem_idx" ON "RecipeObjective"("ativo", "ordem");
CREATE INDEX "RecipeObjectiveLink_objectiveId_idx" ON "RecipeObjectiveLink"("objectiveId");

-- As seis categorias e os seis objetivos que ja existiam no codigo. Os ids sao
-- legiveis de proposito: isso deixa a migracao e o seed repetiveis sem gerar
-- linhas duplicadas a cada execucao.
INSERT INTO "RecipeCategory" ("id", "nome", "slug", "icone", "ordem") VALUES
  ('cat-cafe-da-manha', 'Café da manhã', 'cafe-da-manha', 'cafe-outline', 1),
  ('cat-refeicoes',     'Refeições',     'refeicoes',     'restaurant-outline', 2),
  ('cat-lanches',       'Lanches',       'lanches',       'nutrition-outline', 3),
  ('cat-bebidas',       'Bebidas',       'bebidas',       'water-outline', 4),
  ('cat-chas',          'Chás',          'chas',          'leaf-outline', 5),
  ('cat-doces',         'Doces saudáveis', 'doces',       'ice-cream-outline', 6);

INSERT INTO "RecipeObjective" ("id", "nome", "slug", "icone", "ordem") VALUES
  ('obj-digestao',  'Digestão',  'digestao',  'leaf-outline', 1),
  ('obj-energia',   'Energia',   'energia',   'flash-outline', 2),
  ('obj-sono',      'Sono',      'sono',      'bed-outline', 3),
  ('obj-proteina',  'Proteína',  'proteina',  'barbell-outline', 4),
  ('obj-leveza',    'Leveza',    'leveza',    'nutrition-outline', 5),
  ('obj-imunidade', 'Imunidade', 'imunidade', 'shield-checkmark-outline', 6);

-- Religa as receitas que ja existem, pelo slug que elas guardavam.
ALTER TABLE "Recipe" ADD COLUMN "categoriaId" TEXT;

UPDATE "Recipe" r
SET "categoriaId" = c."id"
FROM "RecipeCategory" c
WHERE c."slug" = r."categoria";

-- O alias do unnest nao pode se chamar "slug": o Postgres nao saberia se a
-- comparacao fala dele ou da coluna da tabela de objetivos.
INSERT INTO "RecipeObjectiveLink" ("recipeId", "objectiveId")
SELECT r."id", o."id"
FROM "Recipe" r
JOIN LATERAL unnest(r."objetivos") AS escolhido(valor) ON true
JOIN "RecipeObjective" o ON o."slug" = escolhido.valor;

-- Receita cuja categoria nao bateu com nenhuma das seis iria travar o NOT NULL
-- abaixo. Em vez de falhar no meio, ela cai em "Refeicoes" e fica visivel para
-- quem cataloga corrigir.
UPDATE "Recipe" SET "categoriaId" = 'cat-refeicoes' WHERE "categoriaId" IS NULL;

ALTER TABLE "Recipe" ALTER COLUMN "categoriaId" SET NOT NULL;

-- So agora as colunas antigas podem cair.
DROP INDEX IF EXISTS "Recipe_categoria_idx";
ALTER TABLE "Recipe" DROP COLUMN "categoria";
ALTER TABLE "Recipe" DROP COLUMN "objetivos";

-- AddForeignKey
CREATE INDEX "Recipe_categoriaId_idx" ON "Recipe"("categoriaId");

ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_categoriaId_fkey"
  FOREIGN KEY ("categoriaId") REFERENCES "RecipeCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "RecipeObjectiveLink" ADD CONSTRAINT "RecipeObjectiveLink_recipeId_fkey"
  FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RecipeObjectiveLink" ADD CONSTRAINT "RecipeObjectiveLink_objectiveId_fkey"
  FOREIGN KEY ("objectiveId") REFERENCES "RecipeObjective"("id") ON DELETE CASCADE ON UPDATE CASCADE;
