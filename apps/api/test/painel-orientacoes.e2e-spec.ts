import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearAyurveda } from './../src/ayurveda/semear-ayurveda.js';
import { criarContaVerificada } from './conta-de-teste.js';

/** Orientações ayurvédicas pelo lado de quem cataloga (ADM-07). */
describe('Painel · orientações ayurvédicas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const contas = {
    aluno: `ori-aluno-${marca}@life.local`,
    professor: `ori-prof-${marca}@life.local`,
    outroProfessor: `ori-prof2-${marca}@life.local`,
    master: `ori-master-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};
  const criadas: string[] = [];
  let orientacaoId = '';

  const fichaValida = {
    dosha: 'vata',
    titulo: 'Rotina da tarde para vata',
    resumo: 'A tradição associa horários regulares ao apaziguamento de vata.',
    tradicao: 'Os textos clássicos descrevem a tarde como o período de vata.',
    fisiologia: 'A literatura observa variação do cortisol ao longo do dia.',
    acoes: ['Comer em horário fixo', 'Beber água morna', 'Dormir antes das onze'],
  };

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

    await semearAyurveda(prisma);

    for (const [papel, email] of Object.entries(contas)) {
      const conta = await criarContaVerificada(app, {
        nome: `Pessoa ${email}`,
        email,
        senha: 'segredo123',
      });
      tokens[papel] = conta.accessToken;

      if (papel === 'aluno') {
        await prisma.onboardingProfile.upsert({
          where: { userId: conta.id },
          create: { userId: conta.id, constituicao: 'vata' },
          update: { constituicao: 'vata' },
        });
      }
    }

    await prisma.user.updateMany({
      where: { email: { in: [contas.professor, contas.outroProfessor] } },
      data: { papel: 'PROFESSOR' },
    });
    await prisma.user.update({ where: { email: contas.master }, data: { papel: 'MASTER' } });
  });

  afterAll(async () => {
    await prisma.ayurvedaGuidance.deleteMany({ where: { id: { in: criadas } } });
    await prisma.user.deleteMany({ where: { email: { in: Object.values(contas) } } });
    await app.close();
  });

  function como(papel: keyof typeof contas) {
    return { Authorization: `Bearer ${tokens[papel]}` };
  }

  it('ADM-01: aluno não entra nas orientações do painel', async () => {
    await request(app.getHttpServer()).get('/painel/orientacoes').set(como('aluno')).expect(403);
    await request(app.getHttpServer()).get('/painel/orientacoes').expect(401);
  });

  it('ADM-07: orientação nasce em rascunho e não abre para o aluno', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/painel/orientacoes')
      .set(como('professor'))
      .send(fichaValida)
      .expect(201);

    orientacaoId = resposta.body.id as string;
    criadas.push(orientacaoId);

    expect(orientacaoId).toMatch(/^AYU-/);
    expect(resposta.body.status).toBe('RASCUNHO');

    await request(app.getHttpServer())
      .get(`/ayurveda/orientacoes/${orientacaoId}`)
      .set(como('aluno'))
      .expect(404);
  });

  it('AYU-002: tradição e fisiologia ficam em campos separados', async () => {
    const resposta = await request(app.getHttpServer())
      .get(`/painel/orientacoes/${orientacaoId}`)
      .set(como('professor'))
      .expect(200);

    expect(resposta.body.tradicao).toBe(fichaValida.tradicao);
    expect(resposta.body.fisiologia).toBe(fichaValida.fisiologia);
    expect(resposta.body.tradicao).not.toBe(resposta.body.fisiologia);
  });

  it('F3.13: professor não vê o rascunho de outro professor', async () => {
    await request(app.getHttpServer())
      .get(`/painel/orientacoes/${orientacaoId}`)
      .set(como('outroProfessor'))
      .expect(403);
  });

  it('F3.13: professor não aprova a própria orientação', async () => {
    await request(app.getHttpServer())
      .post(`/painel/orientacoes/${orientacaoId}/revisao`)
      .set(como('professor'))
      .expect(201);

    await request(app.getHttpServer())
      .post(`/painel/orientacoes/${orientacaoId}/aprovacao`)
      .set(como('professor'))
      .expect(403);
  });

  it('ADM-07: o master aprova e a orientação passa a abrir para o aluno', async () => {
    await request(app.getHttpServer())
      .post(`/painel/orientacoes/${orientacaoId}/aprovacao`)
      .set(como('master'))
      .expect(201);

    await request(app.getHttpServer())
      .get(`/ayurveda/orientacoes/${orientacaoId}`)
      .set(como('aluno'))
      .expect(200);
  });

  it('F3.10: editar orientação publicada não a tira do ar', async () => {
    await request(app.getHttpServer())
      .put(`/painel/orientacoes/${orientacaoId}`)
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Rotina da tarde para vata (revisada)' })
      .expect(200);

    const noAr = await request(app.getHttpServer())
      .get(`/ayurveda/orientacoes/${orientacaoId}`)
      .set(como('aluno'))
      .expect(200);
    expect(noAr.body.titulo).toBe('Rotina da tarde para vata');

    const ficha = await request(app.getHttpServer())
      .get(`/painel/orientacoes/${orientacaoId}`)
      .set(como('professor'))
      .expect(200);
    expect(ficha.body.status).toBe('EM_REVISAO');
    expect(ficha.body.titulo).toBe('Rotina da tarde para vata (revisada)');
  });

  it('ADM-07: `ativo` aposenta sem recomeçar o fluxo', async () => {
    // São coisas diferentes: `status` é o caminho até publicar, `ativo` tira do
    // rodízio o que já está publicado.
    await request(app.getHttpServer())
      .post(`/painel/orientacoes/${orientacaoId}/aprovacao`)
      .set(como('master'))
      .expect(201);

    // Pela rota do painel, que é por onde o professor desmarca a caixa. Mandar
    // `ativo: false` direto no banco provaria só que a coluna existe. A tela
    // devolve a ficha que carregou, com a caixa desmarcada e nada mais.
    const atual = await request(app.getHttpServer())
      .get(`/painel/orientacoes/${orientacaoId}`)
      .set(como('professor'))
      .expect(200);

    await request(app.getHttpServer())
      .put(`/painel/orientacoes/${orientacaoId}`)
      .set(como('professor'))
      .send({
        dosha: atual.body.dosha,
        titulo: atual.body.titulo,
        resumo: atual.body.resumo,
        tradicao: atual.body.tradicao,
        fisiologia: atual.body.fisiologia,
        acoes: atual.body.acoes,
        ativo: false,
      })
      .expect(200);

    await request(app.getHttpServer())
      .get(`/ayurveda/orientacoes/${orientacaoId}`)
      .set(como('aluno'))
      .expect(404);

    const ficha = await request(app.getHttpServer())
      .get(`/painel/orientacoes/${orientacaoId}`)
      .set(como('professor'))
      .expect(200);
    // Nem volta para a fila, nem fica dizendo que está no rodízio.
    expect(ficha.body.status).toBe('APROVADO');
    expect(ficha.body.ativo).toBe(false);

    const lista = await request(app.getHttpServer())
      .get('/painel/orientacoes')
      .set(como('professor'))
      .expect(200);
    const naLista = lista.body.find((item: { id: string }) => item.id === orientacaoId);
    expect(naLista?.ativo).toBe(false);
  });

  it('AYU: recusa menos de duas ou mais de quatro ações', async () => {
    await request(app.getHttpServer())
      .post('/painel/orientacoes')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Com uma ação só', acoes: ['Beber água morna'] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/painel/orientacoes')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Com cinco ações', acoes: ['a', 'b', 'c', 'd', 'e'] })
      .expect(400);
  });

  it('AYU: recusa dosha fora dos quatro slugs do perfil', async () => {
    await request(app.getHttpServer())
      .post('/painel/orientacoes')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Dosha inventado', dosha: 'agni' })
      .expect(400);
  });

  it('seção 9: recusa orientação que promete resultado no resumo', async () => {
    await request(app.getHttpServer())
      .post('/painel/orientacoes')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Promete', resumo: 'Previne a insônia em uma semana.' })
      .expect(400);
  });

  it('seção 9: recusa promessa dentro das ações', async () => {
    await request(app.getHttpServer())
      .post('/painel/orientacoes')
      .set(como('professor'))
      .send({
        ...fichaValida,
        titulo: 'Promete na ação',
        acoes: ['Beber água morna', 'Tomar chá que melhora a digestão'],
      })
      .expect(400);
  });

  it('F3.14: a lista de orientações do painel não traz dado de saúde de aluno', async () => {
    const lista = await request(app.getHttpServer())
      .get('/painel/orientacoes')
      .set(como('master'))
      .expect(200);

    const campos = new Set(lista.body.flatMap((item: object) => Object.keys(item)));
    for (const proibido of ['condicoes', 'regiaoDaDor', 'saude', 'checkins', 'constituicao']) {
      expect(campos, `vazou ${proibido}`).not.toContain(proibido);
    }
  });
});
