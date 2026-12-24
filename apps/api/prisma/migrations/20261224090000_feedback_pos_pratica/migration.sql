-- PRA-05 e PRA-06: feedback pós-prática completo e os cinco tipos de evento.

-- Dois tipos de evento que o PRA-06 pede e o enum não tinha.
ALTER TYPE "EventType" ADD VALUE IF NOT EXISTS 'INTERROMPIDA' BEFORE 'TROCADA';
ALTER TYPE "EventType" ADD VALUE IF NOT EXISTS 'REPETIDA' BEFORE 'TROCADA';

-- A terceira pergunta do PRA-05 ("Melhor / Igual / Pior") e o tempo de quem
-- interrompeu no meio. As duas são opcionais: o feedback inteiro é opcional.
ALTER TABLE "PracticeEvent" ADD COLUMN IF NOT EXISTS "comparacao" TEXT;
ALTER TABLE "PracticeEvent" ADD COLUMN IF NOT EXISTS "segundosAssistidos" INTEGER;
