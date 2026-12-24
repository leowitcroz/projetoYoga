import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearCozinha } from './../src/cozinha/semear-cozinha.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Receitas pelo lado de quem cataloga (ADM-07).
 *
 * Fecha a pendência P-08: até aqui, receita só entrava pelo seed, então a
 * equipe não conseguia publicar nenhuma sozinha.
 */
describe('Painel · receitas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const contas = {
    aluno: `rec-aluno-${marca}@life.local`,
    professor: `rec-prof-${marca}@life.local`,
    outroProfessor: `rec-prof2-${marca}@life.local`,
    master: `rec-master-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};
  const criadas: string[] = [];
  let receitaId = '';
  let categoriaId = '';
  let objetivoId = '';

  const fichaValida = {
    titulo: 'Chá de teste do painel',
    subtitulo: 'Para a tarde',
    tempoMin: 10,
    dificuldade: 'facil',
    destaqueTag: 'Leveza',
    ingredientes: ['1 colher de erva-doce', '300 ml de água'],
    preparo: ['Ferver a água', 'Abafar por cinco minutos', 'Coar'],
    nutricao: 'A erva-doce contém anetol, descrito na literatura como carminativo.',
    ayurveda: 'A tradição associa a erva-doce ao apaziguamento de vata.',
    alergenos: [],
    objetivoIds: [] as string[],
    categoriaId: '',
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

    await semearCozinha(prisma);
    const categoria = await prisma.recipeCategory.findFirstOrThrow({ where: { ativo: true } });
    const objetivo = await prisma.recipeObjective.findFirstOrThrow({ where: { ativo: true } });
    categoriaId = categoria.id;
    objetivoId = objetivo.id;
    fichaValida.categoriaId = categoriaId;

    for (const [papel, email] of Object.entries(contas)) {
      const conta = await criarContaVerificada(app, {
        nome: `Pessoa ${email}`,
        email,
        senha: 'segredo123',
      });
      tokens[papel] = conta.accessToken;
    }

    await prisma.user.updateMany({
      where: { email: { in: [contas.professor, contas.outroProfessor] } },
      data: { papel: 'PROFESSOR' },
    });
    await prisma.user.update({ where: { email: contas.master }, data: { papel: 'MASTER' } });
  });

  afterAll(async () => {
    await prisma.recipeObjectiveLink.deleteMany({ where: { recipeId: { in: criadas } } });
    await prisma.recipe.deleteMany({ where: { id: { in: criadas } } });
    await prisma.user.deleteMany({ where: { email: { in: Object.values(contas) } } });
    await app.close();
  });

  function como(papel: keyof typeof contas) {
    return { Authorization: `Bearer ${tokens[papel]}` };
  }

  it('ADM-01: aluno não entra nas receitas do painel', async () => {
    await request(app.getHttpServer()).get('/painel/receitas').set(como('aluno')).expect(403);
    await request(app.getHttpServer()).get('/painel/receitas').expect(401);
  });

  it('ADM-07: professor cria receita e ela nasce em rascunho', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({ ...fichaValida, objetivoIds: [objetivoId] })
      .expect(201);

    receitaId = resposta.body.id as string;
    criadas.push(receitaId);

    expect(receitaId).toMatch(/^REC-/);
    expect(resposta.body.status).toBe('RASCUNHO');

    const linha = await prisma.recipe.findUniqueOrThrow({ where: { id: receitaId } });
    const autor = await prisma.user.findUniqueOrThrow({ where: { email: contas.professor } });
    expect(linha.autorId).toBe(autor.id);
  });

  it('COZ-02: nutrição e Ayurveda ficam em campos separados', async () => {
    const resposta = await request(app.getHttpServer())
      .get(`/painel/receitas/${receitaId}`)
      .set(como('professor'))
      .expect(200);

    expect(resposta.body.nutricao).toBe(fichaValida.nutricao);
    expect(resposta.body.ayurveda).toBe(fichaValida.ayurveda);
    expect(resposta.body.nutricao).not.toBe(resposta.body.ayurveda);
  });

  it('COZ-01: os objetivos marcados vêm de volta na ficha', async () => {
    const resposta = await request(app.getHttpServer())
      .get(`/painel/receitas/${receitaId}`)
      .set(como('professor'))
      .expect(200);

    expect(resposta.body.objetivoIds).toEqual([objetivoId]);
  });

  it('ADM-07: receita em rascunho não aparece para o aluno', async () => {
    const resposta = await request(app.getHttpServer())
      .get('/cozinha/receitas')
      .set(como('aluno'))
      .expect(200);

    const ids = resposta.body.receitas.map((receita: { id: string }) => receita.id);
    expect(ids).not.toContain(receitaId);
  });

  it('F3.13: professor não vê o rascunho de outro professor', async () => {
    await request(app.getHttpServer())
      .get(`/painel/receitas/${receitaId}`)
      .set(como('outroProfessor'))
      .expect(403);

    const lista = await request(app.getHttpServer())
      .get('/painel/receitas')
      .set(como('outroProfessor'))
      .expect(200);
    expect(lista.body.map((item: { id: string }) => item.id)).not.toContain(receitaId);
  });

  it('F3.13: professor não aprova a própria receita', async () => {
    await request(app.getHttpServer())
      .post(`/painel/receitas/${receitaId}/revisao`)
      .set(como('professor'))
      .expect(201);

    await request(app.getHttpServer())
      .post(`/painel/receitas/${receitaId}/aprovacao`)
      .set(como('professor'))
      .expect(403);
  });

  it('ADM-07: o master aprova e a receita aparece na aba Cozinha', async () => {
    await request(app.getHttpServer())
      .post(`/painel/receitas/${receitaId}/aprovacao`)
      .set(como('master'))
      .expect(201);

    const resposta = await request(app.getHttpServer())
      .get('/cozinha/receitas')
      .set(como('aluno'))
      .expect(200);

    const ids = resposta.body.receitas.map((receita: { id: string }) => receita.id);
    expect(ids).toContain(receitaId);
  });

  it('F3.10: editar receita publicada não a tira do ar', async () => {
    await request(app.getHttpServer())
      .put(`/painel/receitas/${receitaId}`)
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Chá de teste do painel (revisado)' })
      .expect(200);

    const resposta = await request(app.getHttpServer())
      .get(`/cozinha/receitas/${receitaId}`)
      .set(como('aluno'))
      .expect(200);

    expect(resposta.body.titulo).toBe('Chá de teste do painel');

    const ficha = await request(app.getHttpServer())
      .get(`/painel/receitas/${receitaId}`)
      .set(como('professor'))
      .expect(200);
    expect(ficha.body.status).toBe('EM_REVISAO');
    expect(ficha.body.titulo).toBe('Chá de teste do painel (revisado)');
  });

  it('F3.10: aprovar a edição publica o texto novo', async () => {
    await request(app.getHttpServer())
      .post(`/painel/receitas/${receitaId}/aprovacao`)
      .set(como('master'))
      .expect(201);

    const resposta = await request(app.getHttpServer())
      .get(`/cozinha/receitas/${receitaId}`)
      .set(como('aluno'))
      .expect(200);

    expect(resposta.body.titulo).toBe('Chá de teste do painel (revisado)');
  });

  it('ADM-06: a devolução guarda o comentário do master', async () => {
    const nova = await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Receita para devolver' })
      .expect(201);

    const id = nova.body.id as string;
    criadas.push(id);

    await request(app.getHttpServer())
      .post(`/painel/receitas/${id}/revisao`)
      .set(como('professor'))
      .expect(201);

    await request(app.getHttpServer())
      .post(`/painel/receitas/${id}/devolucao`)
      .set(como('master'))
      .send({ comentario: 'Falta dizer a quantidade de água no preparo.' })
      .expect(201);

    const ficha = await request(app.getHttpServer())
      .get(`/painel/receitas/${id}`)
      .set(como('professor'))
      .expect(200);

    expect(ficha.body.status).toBe('DEVOLVIDO');
    expect(ficha.body.comentarioRevisao).toContain('quantidade de água');
  });

  it('seção 9: recusa receita que promete resultado na nutrição', async () => {
    await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({
        ...fichaValida,
        titulo: 'Receita que promete',
        nutricao: 'Melhora a digestão em poucos dias.',
      })
      .expect(400);
  });

  it('seção 9: recusa receita que promete resultado no bloco ayurvédico', async () => {
    await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({
        ...fichaValida,
        titulo: 'Receita que promete de novo',
        ayurveda: 'Elimina o excesso de kapha.',
      })
      .expect(400);
  });

  it('COZ-01: recusa alérgeno fora da lista fechada', async () => {
    await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Receita torta', alergenos: ['trigo'] })
      .expect(400);
  });

  it('recusa ficha incompleta em vez de gravar pela metade', async () => {
    await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'ab' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Sem categoria', categoriaId: 'nao-existe' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/painel/receitas')
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Sem preparo', preparo: [] })
      .expect(400);
  });

  it('F3.14: a lista de receitas do painel não traz dado de saúde de aluno', async () => {
    const lista = await request(app.getHttpServer())
      .get('/painel/receitas')
      .set(como('master'))
      .expect(200);

    const campos = new Set(lista.body.flatMap((item: object) => Object.keys(item)));
    for (const proibido of ['alergias', 'condicoes', 'regiaoDaDor', 'saude', 'checkins']) {
      expect(campos, `vazou ${proibido}`).not.toContain(proibido);
    }
  });
});
