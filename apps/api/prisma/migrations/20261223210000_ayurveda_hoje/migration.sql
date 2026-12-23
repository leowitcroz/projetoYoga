-- "Ayurveda hoje" (AYV-03): a orientação e a dica do dia.
--
-- Tabelas novas, sem religar nada: nenhuma das duas existia antes.

CREATE TABLE "AyurvedaGuidance" (
    "id" TEXT NOT NULL,
    "dosha" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumo" TEXT NOT NULL,
    "tradicao" TEXT NOT NULL,
    "fisiologia" TEXT,
    "acoes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "imagemUrl" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AyurvedaGuidance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AyurvedaTip" (
    "id" TEXT NOT NULL,
    "dosha" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "icone" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AyurvedaTip_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AyurvedaGuidance_ativo_dosha_idx" ON "AyurvedaGuidance"("ativo", "dosha");
CREATE INDEX "AyurvedaTip_ativo_dosha_idx" ON "AyurvedaTip"("ativo", "dosha");
