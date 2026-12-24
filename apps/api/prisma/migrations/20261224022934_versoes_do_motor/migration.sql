-- CreateTable
CREATE TABLE "EngineConfigVersion" (
    "id" TEXT NOT NULL,
    "versao" TEXT NOT NULL,
    "config" JSONB NOT NULL,
    "autorId" TEXT,
    "baseadaEm" TEXT,
    "vigente" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EngineConfigVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EngineConfigVersion_versao_key" ON "EngineConfigVersion"("versao");

-- CreateIndex
CREATE INDEX "EngineConfigVersion_vigente_idx" ON "EngineConfigVersion"("vigente");

-- CreateIndex
CREATE INDEX "EngineConfigVersion_criadoEm_idx" ON "EngineConfigVersion"("criadoEm");

-- AddForeignKey
ALTER TABLE "EngineConfigVersion" ADD CONSTRAINT "EngineConfigVersion_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Só uma versão vigente por vez. Garantir no banco, e não só no código: duas
-- vigentes fariam a recomendação depender de qual linha o findFirst pegasse.
CREATE UNIQUE INDEX "EngineConfigVersion_uma_vigente"
  ON "EngineConfigVersion" ("vigente") WHERE "vigente" = true;
