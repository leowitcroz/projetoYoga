-- EU-01/JOR-002: a meta semanal passa a ser escolhida pela pessoa.
-- Vazio continua valendo: significa "use a padrão da config vigente".
ALTER TABLE "OnboardingProfile" ADD COLUMN IF NOT EXISTS "frequenciaDesejada" INTEGER;
