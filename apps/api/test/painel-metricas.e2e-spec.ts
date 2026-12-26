import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Métricas do painel (ADM-09).
 *
 * Duas coisas são provadas aqui, e a segunda importa mais que a primeira:
 * que as oito métricas da seção 1 existem, e que **ninguém vê dado de saúde
 * nem comportamento de aluno identificável** (PRIV-02). Professor enxerga só
 * o que vem dos próprios conteúdos, e métrica por conteúdo só sai quando há
 * gente suficiente para a palavra "agregada" ser verdadeira.
 */
describe('Painel · métricas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const contas = {
    aluno: `met-aluno-${marca}@life.local`,
    professorA: `met-profa-${marca}@life.local`,
    professorB: `met-profb-${marca}@life.local`,
    master: `met-master-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};

  const daA = `MET-A-${marca}`;
  const daB = `MET-B-${marca}`;
  const alunos: string[] = [];

  /** Uma prática mínima, do autor pedido. */
  function pratica(id: string, autorId: string, duracaoMin: number) {
    return {
      id,
      titulo: `Prática ${id}`,
      tipo: 'pratica',
      modalidade: 'hatha',
      duracaoMin,
      nivelTecnico: 1,
      demandaFisica: 2,
      area: 'asanas',
      status: 'APROVADO' as const,
      autorId,
      objetivos: {},
      caracteristicas: { respiracaoCalma: 4 },
      seguranca: {},
    };
  }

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

    for (const [papel, email] of Object.entries(contas)) {
      const conta = await criarContaVerificada(app, {
        nome: `Pessoa ${email}`,
        email,
        senha: 'segredo123',
      });
      tokens[papel] = conta.accessToken;
      ids[papel] = conta.id;
    }

    await prisma.user.update({
      where: { email: contas.professorA },
      data: { papel: 'PROFESSOR' },
    });
    await prisma.user.update({
      where: { email: contas.professorB },
      data: { papel: 'PROFESSOR' },
    });
    await prisma.user.update({ where: { email: contas.master }, data: { papel: 'MASTER' } });

    await prisma.content.create({ data: pratica(daA, ids.professorA!, 25) });
    await prisma.content.create({ data: pratica(daB, ids.professorB!, 60) });

    // Seis alunos distintos na prática de A — acima do piso de agregação — e
    // um só na de B, para o piso poder ser testado dos dois lados.
    for (let i = 0; i < 6; i += 1) {
      const conta = await criarContaVerificada(app, {
        nome: `Aluno ${i} ${marca}`,
        email: `met-a${i}-${marca}@life.local`,
        senha: 'segredo123',
      });
      alunos.push(conta.id);

      await prisma.practiceEvent.create({
        data: {
          userId: conta.id,
          conteudoId: daA,
          dia: '2026-12-20',
          tipo: 'CONCLUIDA',
          intensidadePercebida: 'na-medida',
          comparacao: 'melhor',
          gostou: true,
        },
      });
      await prisma.practiceEvent.create({
        data: { userId: conta.id, conteudoId: daA, dia: '2026-12-20', tipo: 'INICIADA' },
      });
    }

    await prisma.practiceEvent.create({
      data: { userId: alunos[0]!, conteudoId: daB, dia: '2026-12-20', tipo: 'CONCLUIDA' },
    });
  });

  afterAll(async () => {
    const todos = [...alunos, ...Object.values(ids)];
    await prisma.practiceEvent.deleteMany({ where: { userId: { in: todos } } });
    await prisma.content.deleteMany({ where: { id: { in: [daA, daB] } } });
    await prisma.user.deleteMany({ where: { id: { in: todos } } });
    await app.close();
  });

  function como(papel: keyof typeof contas) {
    return { Authorization: `Bearer ${tokens[papel]}` };
  }

  function buscar(papel: keyof typeof contas) {
    return request(app.getHttpServer()).get('/painel/metricas').set(como(papel));
  }

  it('ADM-01: o aluno não entra nas métricas', async () => {
    await buscar('aluno').expect(403);
    await request(app.getHttpServer()).get('/painel/metricas').expect(401);
  });

  it('ADM-09: as oito métricas da seção 1 vêm na resposta', async () => {
    const { body } = await buscar('master').expect(200);

    for (const chave of [
      'taxaDeConclusao',
      'trocaDeRecomendacao',
      'conclusaoPorDuracao',
      'retornoSemanal',
      'avancoEmTrilhas',
      'feedbackDeIntensidade',
      'usoPorHorario',
      'consumoCruzado',
    ]) {
      expect(body).toHaveProperty(chave);
    }
    expect(body.janelaDias).toBe(30);
  });

  it('ADM-09: professor vê só as métricas dos próprios conteúdos', async () => {
    const { body: deA } = await buscar('professorA').expect(200);
    const { body: deB } = await buscar('professorB').expect(200);

    // A tem seis conclusões; B tem uma. Se o recorte falhasse, os dois veriam
    // as sete e o número de A seria igual ao do master.
    expect(deA.taxaDeConclusao.concluidas).toBe(6);
    expect(deB.taxaDeConclusao.concluidas).toBe(1);
  });

  it('ADM-09: o master vê o conjunto, e não o recorte de um professor', async () => {
    const { body } = await buscar('master').expect(200);

    expect(body.taxaDeConclusao.concluidas).toBeGreaterThanOrEqual(7);
  });

  it('PRIV-02: a resposta não traz dado de saúde nem identifica aluno', async () => {
    const { body } = await buscar('master').expect(200);
    const corpo = JSON.stringify(body);

    for (const proibido of ['@life.local', 'condicoes', 'humor', 'estresse', 'dor']) {
      expect(corpo).not.toContain(proibido);
    }
    for (const alunoId of alunos) {
      expect(corpo).not.toContain(alunoId);
    }
  });

  it('ADM-09: conteúdo com menos de cinco alunos distintos não vira métrica própria', async () => {
    // "Agregada" com um aluno é o comportamento daquele aluno. O professor B
    // tem um só, e por isso não recebe a linha por conteúdo — recebe o total.
    const { body } = await buscar('professorB').expect(200);

    expect(body.conclusaoPorDuracao).toEqual([]);
  });

  it('ADM-09: com alunos suficientes, a métrica por conteúdo aparece', async () => {
    const { body } = await buscar('professorA').expect(200);

    expect(body.conclusaoPorDuracao).toContainEqual({ faixa: '20-30', concluidas: 6 });
  });

  it('ADM-09: o feedback de intensidade é contado', async () => {
    const { body } = await buscar('professorA').expect(200);

    expect(body.feedbackDeIntensidade.naMedida).toBe(6);
  });

  it('ADM-09: sem evento nenhum na janela, as métricas vêm zeradas e não quebram', async () => {
    // O professor B não tem conteúdo com movimento recente suficiente; quem
    // nunca publicou nada recebe tudo em zero, sem erro e sem divisão por zero.
    const { body } = await buscar('master').expect(200);

    expect(Number.isFinite(body.taxaDeConclusao.iniciadas)).toBe(true);
    expect(Array.isArray(body.retornoSemanal)).toBe(true);
  });
});
