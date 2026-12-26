import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearCatalogo } from './semear-catalogo.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * A área "Eu" (EU-01).
 *
 * O que estes testes guardam: a conta do progresso chegar inteira à tela, e
 * nada de saúde escapar por esta rota (PRIV-02).
 */
describe('Eu (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const email = `eu-${marca}@life.local`;
  const hoje = '2026-09-28';
  const ontem = '2026-09-27';
  let token = '';
  let userId = '';
  let conteudoId = '';
  let cursoId = '';
  let categoriaId = '';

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

    await semearCatalogo(prisma);

    const conta = await criarContaVerificada(app, {
      nome: 'Quem pratica',
      email,
      aceiteSaude: true,
      onboarding: {
        objetivoPrincipal: 'estresse',
        objetivosSecundarios: [],
        experiencia: { asanas: 'comecando' },
        estilos: ['Hatha'],
        passoConcluido: 5,
      },
      saude: { condicoes: ['ansiedade'] },
    });
    token = conta.accessToken;
    userId = conta.id;

    // Esta suíte semeia o que afirma, em vez de contar com o banco de
    // desenvolvimento: duas práticas em dias seguidos, uma aula concluída e
    // uma receita salva.
    const pratica = await prisma.content.findFirst({ where: { status: 'APROVADO' } });
    conteudoId = pratica!.id;

    await prisma.practiceEvent.createMany({
      data: [
        { userId, conteudoId, dia: ontem, tipo: 'CONCLUIDA' },
        { userId, conteudoId, dia: hoje, tipo: 'CONCLUIDA' },
      ],
    });

    const curso = await prisma.course.create({
      data: {
        id: `CUR-eu-${marca}`,
        titulo: 'Curso de teste',
        tema: 'estresse',
        status: 'APROVADO',
        aulas: { create: [{ id: `AULA-eu-${marca}`, titulo: 'Aula de teste', ordem: 1 }] },
      },
    });
    cursoId = curso.id;
    await prisma.lessonEvent.create({ data: { userId, lessonId: `AULA-eu-${marca}` } });

    const categoria = await prisma.recipeCategory.create({
      data: { nome: `Teste ${marca}`, slug: `eu-${marca}` },
    });
    categoriaId = categoria.id;
    const receita = await prisma.recipe.create({
      data: {
        id: `REC-eu-${marca}`,
        titulo: 'Receita de teste',
        tempoMin: 20,
        categoriaId,
        status: 'APROVADO',
      },
    });
    await prisma.savedRecipe.create({ data: { userId, recipeId: receita.id } });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.course.deleteMany({ where: { id: cursoId } });
    await prisma.recipe.deleteMany({ where: { id: `REC-eu-${marca}` } });
    await prisma.recipeCategory.deleteMany({ where: { id: categoriaId } });
    await app.close();
  });

  function pedir(caminho: string) {
    return request(app.getHttpServer()).get(caminho).set('Authorization', `Bearer ${token}`);
  }

  it('EU-01: o progresso soma o que a pessoa fez', async () => {
    const resposta = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);

    expect(resposta.body).toMatchObject({
      praticas: 2,
      diasSeguidos: 2,
      aulasConcluidas: 1,
      receitasSalvas: 1,
    });
    expect(resposta.body.minutosTotais).toBeGreaterThan(0);
    expect(resposta.body.semana.meta).toBeGreaterThan(0);
  });

  it('EU-01: a meta escolhida no perfil vence a padrão do motor (JOR-002)', async () => {
    await prisma.onboardingProfile.update({
      where: { userId },
      data: { frequenciaDesejada: 5 },
    });

    const resposta = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);
    expect(resposta.body.semana.meta).toBe(5);

    await prisma.onboardingProfile.update({
      where: { userId },
      data: { frequenciaDesejada: null },
    });
  });

  it('exige login', async () => {
    await request(app.getHttpServer()).get(`/eu/progresso?dia=${hoje}`).expect(401);
  });

  it('recusa dia fora do formato', async () => {
    await pedir('/eu/progresso?dia=28-09-2026').expect(400);
    await pedir('/eu/progresso').expect(400);
  });

  it('PRIV-02: o progresso não devolve dado de saúde', async () => {
    // A conta tem uma condição marcada e consentimento ativo: se vazasse por
    // alguma relação incluída sem querer, apareceria aqui.
    const resposta = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);

    expect(JSON.stringify(resposta.body)).not.toMatch(/condic|alerg|dosha|constitui/i);
  });

  it('o progresso é de quem pede, e não da base inteira', async () => {
    const outra = await criarContaVerificada(app, {
      nome: 'Quem nunca praticou',
      email: `eu-outra-${marca}@life.local`,
    });

    const resposta = await request(app.getHttpServer())
      .get(`/eu/progresso?dia=${hoje}`)
      .set('Authorization', `Bearer ${outra.accessToken}`)
      .expect(200);

    expect(resposta.body.praticas).toBe(0);
    expect(resposta.body.diasSeguidos).toBe(0);

    await prisma.user.deleteMany({ where: { email: outra.email } });
  });

  /**
   * EU-03 — a pergunta de revisão do objetivo.
   *
   * O "hoje" destes testes é o dia do aparelho, e o marco é a data em que a
   * conta foi criada: mexer no `criadoEm` é o que deixa a janela de 30 dias
   * cair dentro do dia fixo da suíte.
   */
  describe('EU-03: a revisão do objetivo', () => {
    function responder(corpo: object) {
      return request(app.getHttpServer())
        .post('/eu/objetivo/revisao')
        .set('Authorization', `Bearer ${token}`)
        .send(corpo);
    }

    afterEach(async () => {
      await prisma.onboardingProfile.update({
        where: { userId },
        data: { criadoEm: new Date(), objetivoRevisadoEm: null },
      });
    });

    it('não pergunta a quem acabou de se cadastrar', async () => {
      const resposta = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);

      expect(resposta.body.revisaoDeObjetivo).toBeUndefined();
    });

    it('pergunta passados 30 dias, dizendo qual é o objetivo de hoje', async () => {
      await prisma.onboardingProfile.update({
        where: { userId },
        data: { criadoEm: new Date('2026-08-01T12:00:00Z') },
      });

      const resposta = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);

      expect(resposta.body.revisaoDeObjetivo).toEqual({ objetivo: 'estresse' });
    });

    it('respondida, a pergunta some', async () => {
      await prisma.onboardingProfile.update({
        where: { userId },
        data: { criadoEm: new Date('2026-08-01T12:00:00Z') },
      });

      const resposta = await responder({ manter: true }).expect(201);
      expect(resposta.body.irPara).toBeUndefined();

      // O relógio recomeça hoje, e hoje é depois do dia do aparelho da suíte.
      const depois = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);
      expect(depois.body.revisaoDeObjetivo).toBeUndefined();
    });

    it('"quero ajustar" leva ao perfil, e também cala a pergunta', async () => {
      await prisma.onboardingProfile.update({
        where: { userId },
        data: { criadoEm: new Date('2026-08-01T12:00:00Z') },
      });

      const resposta = await responder({ manter: false }).expect(201);
      expect(resposta.body.irPara).toBe('/tabs/eu/editar');

      const depois = await pedir(`/eu/progresso?dia=${hoje}`).expect(200);
      expect(depois.body.revisaoDeObjetivo).toBeUndefined();
    });

    it('exige login e um corpo com a resposta', async () => {
      await request(app.getHttpServer())
        .post('/eu/objetivo/revisao')
        .send({ manter: true })
        .expect(401);
      await responder({}).expect(400);
      await responder({ manter: 'sim' }).expect(400);
    });
  });

  /**
   * "Minhas anotações" (P-06).
   *
   * A política de privacidade já publicada promete guardar "textos que você
   * escreve em Minhas anotações". Até aqui não havia onde escrever.
   */
  describe('Minhas anotações (P-06)', () => {
    function enviar(corpo: object) {
      return request(app.getHttpServer())
        .put('/eu/anotacoes')
        .set('Authorization', `Bearer ${token}`)
        .send(corpo);
    }

    it('escrever, reler e reescrever uma anotação', async () => {
      const criada = await enviar({ dia: hoje, texto: 'A respiração ficou mais longa.' }).expect(
        200,
      );
      expect(criada.body.id).toBeTruthy();

      const lista = await pedir('/eu/anotacoes').expect(200);
      expect(lista.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: criada.body.id, texto: 'A respiração ficou mais longa.' }),
        ]),
      );

      await enviar({ id: criada.body.id, dia: hoje, texto: 'Reescrita.' }).expect(200);
      const depois = await pedir('/eu/anotacoes').expect(200);
      const mesma = depois.body.find((nota: { id: string }) => nota.id === criada.body.id);
      expect(mesma.texto).toBe('Reescrita.');
      expect(depois.body).toHaveLength(lista.body.length);
    });

    it('a anotação pode estar presa a uma prática, e aí a lista filtra por ela', async () => {
      await enviar({ dia: hoje, conteudoId, texto: 'Esta sequência me acalmou.' }).expect(200);

      const daPratica = await pedir(`/eu/anotacoes?conteudoId=${conteudoId}`).expect(200);
      expect(daPratica.body).toHaveLength(1);
      expect(daPratica.body[0].conteudoId).toBe(conteudoId);
    });

    it('apagar tira a anotação da lista', async () => {
      const criada = await enviar({ dia: hoje, texto: 'Para apagar.' }).expect(200);

      await request(app.getHttpServer())
        .delete(`/eu/anotacoes/${criada.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const lista = await pedir('/eu/anotacoes').expect(200);
      expect(lista.body.map((nota: { id: string }) => nota.id)).not.toContain(criada.body.id);
    });

    it('PRIV-02: a anotação de outra pessoa não se lê, não se edita e não se apaga', async () => {
      const outra = await criarContaVerificada(app, {
        nome: 'Outra pessoa',
        email: `anotacoes-${marca}@life.local`,
        onboarding: {
          objetivoPrincipal: 'sono',
          objetivosSecundarios: [],
          experiencia: { asanas: 'comecando' },
          estilos: ['Hatha'],
          passoConcluido: 5,
        },
      });

      const dela = await request(app.getHttpServer())
        .put('/eu/anotacoes')
        .set('Authorization', `Bearer ${outra.accessToken}`)
        .send({ dia: hoje, texto: 'Isto é só meu.' })
        .expect(200);

      const minhas = await pedir('/eu/anotacoes').expect(200);
      expect(minhas.body.map((nota: { id: string }) => nota.id)).not.toContain(dela.body.id);

      await enviar({ id: dela.body.id, dia: hoje, texto: 'Invadida.' }).expect(404);
      await request(app.getHttpServer())
        .delete(`/eu/anotacoes/${dela.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });

    it('exige login, texto e dia', async () => {
      await request(app.getHttpServer())
        .put('/eu/anotacoes')
        .send({ dia: hoje, texto: 'Sem login.' })
        .expect(401);
      await enviar({ dia: hoje }).expect(400);
      await enviar({ texto: 'Sem dia.' }).expect(400);
      await enviar({ dia: '28/09/2026', texto: 'Dia torto.' }).expect(400);
      await enviar({ dia: hoje, texto: '' }).expect(400);
    });
  });

  describe('EU-02: Minha jornada', () => {
    it('EU-02: exige login', async () => {
      await request(app.getHttpServer()).get('/eu/jornada?dia=2026-12-26').expect(401);
    });

    it('EU-02: quem nao praticou ainda recebe lista vazia, e nao erro', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/eu/jornada?dia=2026-12-26')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(resposta.body.observacoes).toEqual([]);
    });

    it('PRIV-02: a resposta nao traz nada que a pessoa relatou sobre saude', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/eu/jornada?dia=2026-12-26')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const corpo = JSON.stringify(resposta.body);
      for (const palavra of ['dor', 'condicoes', 'humor', 'estresse', 'energia', 'sono']) {
        expect(corpo).not.toContain(palavra);
      }
    });
  });
});
