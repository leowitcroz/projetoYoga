-- CreateTable
CREATE TABLE "Recipe" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "subtitulo" TEXT,
    "imagemUrl" TEXT,
    "tempoMin" INTEGER NOT NULL,
    "dificuldade" TEXT NOT NULL DEFAULT 'facil',
    "destaqueTag" TEXT,
    "categoria" TEXT NOT NULL,
    "objetivos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ingredientes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preparo" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "nutricao" TEXT,
    "ayurveda" TEXT,
    "alergenos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "destaqueHoje" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recipe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitchenLesson" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumo" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "imagemUrl" TEXT,
    "tempoLeituraMin" INTEGER NOT NULL DEFAULT 4,
    "categoria" TEXT NOT NULL DEFAULT 'tecnica',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitchenLesson_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Recipe_categoria_idx" ON "Recipe"("categoria");

-- CreateIndex
CREATE INDEX "Recipe_destaqueHoje_idx" ON "Recipe"("destaqueHoje");
