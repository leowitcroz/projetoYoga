-- Assistir dentro do app (F5.1c): EDU-07 e a parte do PRA-03 que é do app.
--
-- Tudo aqui é aditivo: uma coluna opcional e uma tabela nova. Nenhuma linha
-- existente muda, então `prisma migrate deploy` aplica sem perguntar nada.

-- Capa própria da aula. Vazia = a aula continua usando a capa do curso, que é
-- como todas as aulas de hoje funcionam.
ALTER TABLE "Lesson" ADD COLUMN "capaUrl" TEXT;

-- Onde a pessoa parou num vídeo.
CREATE TABLE "VideoProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conteudoId" TEXT,
    "aulaId" TEXT,
    "segundosVistos" INTEGER NOT NULL DEFAULT 0,
    "duracaoSeg" INTEGER NOT NULL DEFAULT 0,
    "ultimoAcessoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoProgress_pkey" PRIMARY KEY ("id")
);

-- Exatamente um alvo por linha: ou é prática, ou é aula de curso, nunca as
-- duas e nunca nenhuma. O Prisma não sabe declarar isto no schema, então a
-- regra mora aqui — sem ela, uma linha sem alvo nenhum passaria pelas duas
-- chaves estrangeiras sem reclamação.
ALTER TABLE "VideoProgress" ADD CONSTRAINT "VideoProgress_um_alvo_so"
    CHECK (("conteudoId" IS NULL) <> ("aulaId" IS NULL));

-- No Postgres dois NULL não são iguais, então estas duas únicas não brigam:
-- todas as linhas de prática têm "aulaId" NULL e convivem entre si.
CREATE UNIQUE INDEX "VideoProgress_userId_aulaId_key" ON "VideoProgress"("userId", "aulaId");
CREATE UNIQUE INDEX "VideoProgress_userId_conteudoId_key" ON "VideoProgress"("userId", "conteudoId");

-- O "Continuar assistindo" lê por pessoa, do mais recente para o mais antigo.
CREATE INDEX "VideoProgress_userId_ultimoAcessoEm_idx" ON "VideoProgress"("userId", "ultimoAcessoEm");

ALTER TABLE "VideoProgress" ADD CONSTRAINT "VideoProgress_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VideoProgress" ADD CONSTRAINT "VideoProgress_conteudoId_fkey"
    FOREIGN KEY ("conteudoId") REFERENCES "Content"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VideoProgress" ADD CONSTRAINT "VideoProgress_aulaId_fkey"
    FOREIGN KEY ("aulaId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
