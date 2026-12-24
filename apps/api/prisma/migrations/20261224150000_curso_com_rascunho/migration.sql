-- F5.1b / F3.10: editar curso publicado não pode tirá-lo do ar.
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "rascunhoPendente" JSONB;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "statusDoPendente" "ContentStatus";
