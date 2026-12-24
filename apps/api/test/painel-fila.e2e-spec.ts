import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearCozinha } from './../src/cozinha/semear-cozinha.js';
import { criarContaVerificada } from './conta-de-teste.js';
import { CATALOGO_DE_TESTE } from '@life/motor';

/**
 * A fila "Aguardando revisão" (F3.9) depois do ADM-07.
 *
 * Com receita e orientação passando pelo mesmo fluxo, uma fila que só enxerga
 * prática deixaria o master sem ver o que precisa aprovar — aprovação que
 * ninguém vê não é aprovação.
 */
describe('Painel · fila unificada (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const contas = {
    professor: `fila-prof-${marca}@life.local`,
    master: `fila-master-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};

  const praticaId = `PRAT-FILA-${marca}`;
  const receitaId = `REC-FILA-${marca}`;
  const orientacaoId = `AYU-FILA-${marca}`;
  const aprovadaId = `REC-NA-FILA-NAO-${marca}`;

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    await semearCozinha(prisma);

    for (const [papel, email] of Object.entries(contas)) {
      const conta = await criarContaVerificada(app, {
        nome: `Pessoa ${email}`,
        email,
        senha: 'segredo123',
      });
      tokens[papel] = conta.accessToken;
    }
    await prisma.user.update({ where: { email: contas.professor }, data: { papel: 'PROFESSOR' } });
    await prisma.user.update({ where: { email: contas.master }, data: { papel: 'MASTER' } });

    const autor = await prisma.user.findUniqueOrThrow({ where: { email: contas.professor } });
    const categoria = await prisma.recipeCategory.findFirstOrThrow({ where: { ativo: true } });
    const molde = CATALOGO_DE_TESTE[0];

    await prisma.content.create({
      data: {
        id: praticaId,
        tipo: 'pratica',
        titulo: 'Prática esperando revisão',
        modalidade: molde.modalidade,
        area: molde.area,
        duracaoMin: 30,
        nivelTecnico: 2,
        demandaFisica: 2,
        professor: 'Professor da Fila',
        objetivos: {},
        caracteristicas: {},
        seguranca: {},
        status: 'EM_REVISAO',
        autorId: autor.id,
      },
    });

    await prisma.recipe.createMany({
      data: [
        {
          id: receitaId,
          titulo: 'Receita esperando revisão',
          tempoMin: 15,
          categoriaId: categoria.id,
          ingredientes: ['água'],
          preparo: ['ferver'],
          status: 'EM_REVISAO',
          autorId: autor.id,
        },
        {
          id: aprovadaId,
          titulo: 'Receita já aprovada',
          tempoMin: 5,
          categoriaId: categoria.id,
          ingredientes: ['água'],
          preparo: ['ferver'],
          status: 'APROVADO',
          autorId: autor.id,
        },
      ],
    });

    await prisma.ayurvedaGuidance.create({
      data: {
        id: orientacaoId,
        dosha: 'pitta',
        titulo: 'Orientação esperando revisão',
        resumo: 'A tradição associa o meio-dia a pitta.',
        tradicao: 'Os textos descrevem o meio-dia como o período de pitta.',
        acoes: ['Almoçar no horário', 'Evitar o sol do meio-dia'],
        status: 'EM_REVISAO',
        autorId: autor.id,
      },
    });
  });

  afterAll(async () => {
    await prisma.content.deleteMany({ where: { id: praticaId } });
    await prisma.recipe.deleteMany({ where: { id: { in: [receitaId, aprovadaId] } } });
    await prisma.ayurvedaGuidance.deleteMany({ where: { id: orientacaoId } });
    await prisma.user.deleteMany({ where: { email: { in: Object.values(contas) } } });
    await app.close();
  });

  function como(papel: keyof typeof contas) {
    return { Authorization: `Bearer ${tokens[papel]}` };
  }

  it('F3.9: só o master e o admin veem a fila', async () => {
    await request(app.getHttpServer()).get('/painel/fila').set(como('professor')).expect(403);
    await request(app.getHttpServer()).get('/painel/fila').expect(401);
  });

  it('F3.9: a fila mostra prática, receita e orientação em revisão', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/painel/fila')
      .set(como('master'))
      .expect(200);

    const meus = (body as { id: string; tipo: string }[]).filter((item) =>
      [praticaId, receitaId, orientacaoId].includes(item.id),
    );

    expect(meus.map((item) => item.tipo).sort()).toEqual(['orientacao', 'pratica', 'receita']);
  });

  it('F3.9: cada item traz título, autor e uma linha de detalhe', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/painel/fila')
      .set(como('master'))
      .expect(200);

    const receita = (
      body as { id: string; titulo: string; detalhe: string; autor: unknown }[]
    ).find((item) => item.id === receitaId);

    expect(receita?.titulo).toBe('Receita esperando revisão');
    expect(receita?.detalhe).toContain('15');
    expect(receita?.autor).toMatchObject({ nome: expect.any(String) });
  });

  it('F3.9: a fila não traz o que já está aprovado', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/painel/fila')
      .set(como('master'))
      .expect(200);

    expect((body as { id: string }[]).map((item) => item.id)).not.toContain(aprovadaId);
  });

  it('F3.9: a fila vem do mais antigo para o mais novo', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/painel/fila')
      .set(como('master'))
      .expect(200);

    const datas = (body as { atualizadoEm: string }[]).map((item) =>
      new Date(item.atualizadoEm).getTime(),
    );
    expect(datas).toEqual([...datas].sort((a, b) => a - b));
  });

  it('F3.14: a fila não traz dado de saúde de aluno', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/painel/fila')
      .set(como('master'))
      .expect(200);

    const campos = new Set((body as object[]).flatMap((item) => Object.keys(item)));
    for (const proibido of ['condicoes', 'regiaoDaDor', 'saude', 'checkins', 'alergias']) {
      expect(campos, `vazou ${proibido}`).not.toContain(proibido);
    }
  });
});
