-- EU-03: quando a pessoa respondeu pela ultima vez sobre o objetivo principal.
-- Vazio = nunca respondeu, e a data da conta vale como marco.
ALTER TABLE "OnboardingProfile" ADD COLUMN IF NOT EXISTS "objetivoRevisadoEm" TIMESTAMP(3);
