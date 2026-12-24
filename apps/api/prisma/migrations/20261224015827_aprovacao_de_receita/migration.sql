-- DropIndex
DROP INDEX "AyurvedaGuidance_ativo_dosha_idx";

-- AlterTable
ALTER TABLE "AyurvedaGuidance" ADD COLUMN     "atualizadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "autorId" TEXT,
ADD COLUMN     "comentarioRevisao" TEXT,
ADD COLUMN     "rascunhoPendente" JSONB,
ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'RASCUNHO',
ADD COLUMN     "statusDoPendente" "ContentStatus";

-- AlterTable
ALTER TABLE "Content" ADD COLUMN     "rascunhoPendente" JSONB,
ADD COLUMN     "statusDoPendente" "ContentStatus";

-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN     "autorId" TEXT,
ADD COLUMN     "comentarioRevisao" TEXT,
ADD COLUMN     "rascunhoPendente" JSONB,
ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'RASCUNHO',
ADD COLUMN     "statusDoPendente" "ContentStatus";

-- CreateIndex
CREATE INDEX "AyurvedaGuidance_ativo_status_dosha_idx" ON "AyurvedaGuidance"("ativo", "status", "dosha");

-- CreateIndex
CREATE INDEX "AyurvedaGuidance_status_idx" ON "AyurvedaGuidance"("status");

-- CreateIndex
CREATE INDEX "AyurvedaGuidance_autorId_idx" ON "AyurvedaGuidance"("autorId");

-- CreateIndex
CREATE INDEX "Recipe_status_idx" ON "Recipe"("status");

-- CreateIndex
CREATE INDEX "Recipe_autorId_idx" ON "Recipe"("autorId");

-- AddForeignKey
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AyurvedaGuidance" ADD CONSTRAINT "AyurvedaGuidance_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- O que já estava publicado continua publicado. O default RASCUNHO vale para
-- o que entrar daqui em diante; aplicado ao que já existe, esvaziaria a aba
-- Cozinha e a aba Ayurveda de todo mundo no dia da migração.
UPDATE "Recipe" SET "status" = 'APROVADO';
UPDATE "AyurvedaGuidance" SET "status" = 'APROVADO';
