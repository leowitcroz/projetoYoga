-- AYV-02: o check-in semanal de Ayurveda, uma linha por semana ISO.
CREATE TABLE IF NOT EXISTS "AyurvedaWeeklyCheckin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "semana" TEXT NOT NULL,
    "apetite" TEXT NOT NULL,
    "intestino" TEXT NOT NULL,
    "sinais" TEXT[],
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AyurvedaWeeklyCheckin_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AyurvedaWeeklyCheckin_userId_semana_key"
    ON "AyurvedaWeeklyCheckin"("userId", "semana");

ALTER TABLE "AyurvedaWeeklyCheckin"
    ADD CONSTRAINT "AyurvedaWeeklyCheckin_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
