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
    /** Professor sem conteúdo nenhum: o recorte dele é vazio de verdade. */
    professorVazio: `met-vazio-${marca}@life.local`,
    master: `met-master-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};

  /**
   * O dia que os eventos recebem.
   *
   * Semeado em relação a hoje de propósito: a janela de 30 dias do serviço anda
   * com o relógio, então uma data fixa faz a suíte ficar vermelha sozinha
   * quando o calendário passa dela.
   */
  const ONTEM = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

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
    await prisma.user.update({
      where: { email: contas.professorVazio },
      data: { papel: 'PROFESSOR' },
    });

    await prisma.content.create({ data: pratica(daB, ids.professorB!, 60) });

    // Cinco alunos distintos na prática de A — exatamente o piso de agregação,
    // que é onde um erro de um a mais ou um a menos aparece — e um só na de B,
    // para o piso poder ser testado dos dois lados.
    //
    // Cinco, e não seis, porque `/auth/register` aceita 10 cadastros por
    // instância (uma hora de TTL, memória própria por app de teste) e as cinco
    // contas de papel desta suíte ocupam a outra metade.
    for (let i = 0; i < 5; i += 1) {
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
          dia: ONTEM,
          tipo: 'CONCLUIDA',
          hora: 7,
          intensidadePercebida: 'na-medida',
          comparacao: 'melhor',
          gostou: true,
        },
      });
      await prisma.practiceEvent.create({
        data: { userId: conta.id, conteudoId: daA, dia: ONTEM, tipo: 'INICIADA' },
      });
    }

    await prisma.practiceEvent.create({
      data: { userId: alunos[0]!, conteudoId: daB, dia: ONTEM, tipo: 'CONCLUIDA' },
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

    // A tem cinco conclusões e o master seis. Se o recorte falhasse, A veria as
    // sete. B tem um aluno só e por isso não recebe número nenhum (piso).
    expect(deA.taxaDeConclusao.concluidas).toBe(5);
    expect(deB.taxaDeConclusao.concluidas).toBe(0);
  });

  it('ADM-09: o master vê o conjunto, e não o recorte de um professor', async () => {
    const { body } = await buscar('master').expect(200);

    expect(body.taxaDeConclusao.concluidas).toBeGreaterThanOrEqual(6);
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

    expect(body.conclusaoPorDuracao).toContainEqual({ faixa: '20-30', concluidas: 5 });
  });

  it('ADM-09: o feedback de intensidade é contado', async () => {
    const { body } = await buscar('professorA').expect(200);

    expect(body.feedbackDeIntensidade.naMedida).toBe(5);
  });

  it('PRIV-02: professor com menos de cinco alunos não recebe métrica nenhuma', async () => {
    // O cabeçalho da tela afirma "nenhuma linha aqui descreve uma pessoa". Com
    // um aluno só, "5 concluídas às 7h" **é** uma pessoa, e o piso por conteúdo
    // não alcançava os totais nem o horário nem o consumo cruzado.
    const { body } = await buscar('professorB').expect(200);

    expect(body.agregacaoSuficiente).toBe(false);
    expect(body.taxaDeConclusao).toEqual({ concluidas: 0, iniciadas: 0 });
    expect(body.usoPorHorario.every((item: { praticas: number }) => item.praticas === 0)).toBe(
      true,
    );
    expect(body.consumoCruzado).toEqual({ praticou: 0, tambemAprendeu: 0, tambemCozinhou: 0 });
  });

  it('ADM-09: com alunos suficientes, a agregação é declarada suficiente', async () => {
    const { body } = await buscar('professorA').expect(200);

    expect(body.agregacaoSuficiente).toBe(true);
  });

  it('ADM-09: o horário sai do relógio do aparelho, e não do servidor', async () => {
    // Os cinco eventos foram gravados com `hora: 7`. Lendo `criadoEm`, a faixa
    // dependeria do `TZ` do host — o mesmo banco daria resposta diferente em
    // UTC e em BRT.
    const { body } = await buscar('professorA').expect(200);

    expect(body.usoPorHorario).toContainEqual({ faixa: 'manha', praticas: 5 });
    expect(body.usoPorHorario).toContainEqual({ faixa: 'noite', praticas: 0 });
  });

  it('ADM-09: o professor que nunca publicou nada recebe tudo em zero', async () => {
    // Recorte vazio: nenhum conteúdo, nenhum evento, nenhuma divisão por zero.
    // Antes este teste consultava o master — que tem eventos — e afirmava só
    // `Number.isFinite`, de modo que o caso que ele nomeia nunca rodava.
    const { body } = await buscar('professorVazio').expect(200);

    expect(body.taxaDeConclusao).toEqual({ concluidas: 0, iniciadas: 0 });
    expect(body.retornoSemanal).toEqual([]);
    expect(body.avancoEmTrilhas).toEqual([]);
  });
});
