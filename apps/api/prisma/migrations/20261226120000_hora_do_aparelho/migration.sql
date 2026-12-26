-- A hora local de quem praticou, para o EU-02 e o ADM-09 nao lerem o relogio do servidor.
ALTER TABLE "PracticeEvent" ADD COLUMN "hora" INTEGER;
