-- NOT-01 / EU-06: a escolha de lembretes, para sobreviver à troca de aparelho.
ALTER TABLE "OnboardingProfile" ADD COLUMN IF NOT EXISTS "lembretes" JSONB;
