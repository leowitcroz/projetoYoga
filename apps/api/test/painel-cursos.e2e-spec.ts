import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Curso e aula pelo lado de quem cataloga (F5.1b).
 *
 * Fecha a outra metade do EDU-01 a EDU-04: as trilhas da Fase 3 organizam
 * práticas, e o curso com aulas — que o app já lê desde a Fase 4 — só existia
 * pelo seed. Quem escreve o curso é o professor, e nenhuma destas rotas
 * devolve dado de aluno (ADM-10, PRIV-02).
 */
describe('Painel · cursos (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const contas = {
    aluno: `cur-aluno-${marca}@life.local`,
    professor: `cur-prof-${marca}@life.local`,
    master: `cur-master-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};
  const criados: string[] = [];
  let cursoId = '';

  const fichaValida = {
    titulo: 'Fisiologia do movimento',
    descricao: 'O que acontece no corpo quando você se move.',
    tema: 'fisiologia',
    nivel: 1,
    professor: 'Equipe LIFE',
    aulas: [
      {
        titulo: 'O que é fáscia',
        descricao: 'Uma introdução.',
        tipo: 'texto',
        duracaoMin: 8,
        texto: 'A fáscia é o tecido que envolve músculos e órgãos.',
      },
      {
        titulo: 'Como o movimento age nela',
        tipo: 'video',
        duracaoMin: 12,
        videoProvedor: 'youtube',
        videoId: 'abc123',
      },
    ],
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
  });

  afterAll(async () => {
    await prisma.lesson.deleteMany({ where: { cursoId: { in: criados } } });
    await prisma.course.deleteMany({ where: { id: { in: criados } } });
    await prisma.user.deleteMany({ where: { email: { in: Object.values(contas) } } });
    await app.close();
  });

  function como(papel: keyof typeof contas) {
    return { Authorization: `Bearer ${tokens[papel]}` };
  }

  function criar(ficha: object, papel: keyof typeof contas = 'professor') {
    return request(app.getHttpServer()).post('/painel/cursos').set(como(papel)).send(ficha);
  }

  it('ADM-01: o aluno não entra no painel de cursos', async () => {
    await request(app.getHttpServer()).get('/painel/cursos').set(como('aluno')).expect(403);
    await request(app.getHttpServer()).get('/painel/cursos').expect(401);
  });

  it('F5.1b: o professor cria curso com aulas, e ele nasce em rascunho', async () => {
    const resposta = await criar(fichaValida).expect(201);

    cursoId = resposta.body.id as string;
    criados.push(cursoId);

    expect(cursoId).toMatch(/^CUR-/);
    expect(resposta.body.status).toBe('RASCUNHO');

    const aulas = await prisma.lesson.findMany({
      where: { cursoId },
      orderBy: { ordem: 'asc' },
    });
    expect(aulas.map((aula) => aula.ordem)).toEqual([1, 2]);
    expect(aulas[0]?.titulo).toBe('O que é fáscia');
  });

  it('EDU-02: a ficha volta com as aulas na ordem', async () => {
    const resposta = await request(app.getHttpServer())
      .get(`/painel/cursos/${cursoId}`)
      .set(como('professor'))
      .expect(200);

    expect(resposta.body.aulas).toHaveLength(2);
    expect(resposta.body.aulas[1]).toMatchObject({ tipo: 'video', videoId: 'abc123' });
  });

  it('F5.1b: editar reconcilia as aulas — some a que saiu, renumera o resto', async () => {
    await request(app.getHttpServer())
      .put(`/painel/cursos/${cursoId}`)
      .set(como('professor'))
      .send({
        ...fichaValida,
        aulas: [
          fichaValida.aulas[1],
          { titulo: 'Aula nova', tipo: 'texto', duracaoMin: 5, texto: 'Oi.' },
        ],
      })
      .expect(200);

    const aulas = await prisma.lesson.findMany({ where: { cursoId }, orderBy: { ordem: 'asc' } });

    expect(aulas).toHaveLength(2);
    expect(aulas.map((aula) => aula.titulo)).toEqual(['Como o movimento age nela', 'Aula nova']);
    expect(aulas.map((aula) => aula.ordem)).toEqual([1, 2]);
  });

  it('Review Focus 4: curso sem aula nenhuma não vai para revisão', async () => {
    const vazio = await criar({ ...fichaValida, titulo: 'Curso vazio', aulas: [] }).expect(201);
    criados.push(vazio.body.id as string);

    const resposta = await request(app.getHttpServer())
      .post(`/painel/cursos/${vazio.body.id}/revisao`)
      .set(como('professor'))
      .expect(400);

    expect(JSON.stringify(resposta.body.message)).toMatch(/aula/i);
  });

  it('Review Focus 4: nem pela edição o curso chega vazio à fila do master', async () => {
    // O `POST /revisao` barra o curso sem aula, mas editar um curso **aprovado**
    // já mandava a edição para a fila sem passar por ele: aprovada, ela
    // apagaria as aulas e publicaria uma capa com título, que o aluno abre em
    // nada. O mesmo valia para o curso que já está em revisão.
    const curso = await criar({ ...fichaValida, titulo: 'Curso que esvazia' }).expect(201);
    const id = curso.body.id as string;
    criados.push(id);

    await request(app.getHttpServer())
      .post(`/painel/cursos/${id}/revisao`)
      .set(como('professor'))
      .expect(201);

    // Em revisão: a edição vai direto para as colunas que o master vai aprovar.
    const emRevisao = await request(app.getHttpServer())
      .put(`/painel/cursos/${id}`)
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Curso que esvazia', aulas: [] })
      .expect(400);
    expect(JSON.stringify(emRevisao.body.message)).toMatch(/aula/i);

    await request(app.getHttpServer())
      .post(`/painel/cursos/${id}/aprovacao`)
      .set(como('master'))
      .expect(201);

    // Aprovado: a edição espera no rascunho, e seria publicada na aprovação.
    const aprovado = await request(app.getHttpServer())
      .put(`/painel/cursos/${id}`)
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Curso que esvazia', aulas: [] })
      .expect(400);
    expect(JSON.stringify(aprovado.body.message)).toMatch(/aula/i);

    expect(await prisma.lesson.count({ where: { cursoId: id } })).toBe(2);
  });

  it('ADM-07: só o master aprova, e aprovado o curso aparece para o aluno', async () => {
    await request(app.getHttpServer())
      .post(`/painel/cursos/${cursoId}/revisao`)
      .set(como('professor'))
      .expect(201);

    // O professor não aprova o próprio curso.
    await request(app.getHttpServer())
      .post(`/painel/cursos/${cursoId}/aprovacao`)
      .set(como('professor'))
      .expect(403);

    const antes = await request(app.getHttpServer())
      .get('/aprender/cursos')
      .set(como('aluno'))
      .expect(200);
    expect(JSON.stringify(antes.body)).not.toContain(cursoId);

    await request(app.getHttpServer())
      .post(`/painel/cursos/${cursoId}/aprovacao`)
      .set(como('master'))
      .expect(201);

    const depois = await request(app.getHttpServer())
      .get('/aprender/cursos')
      .set(como('aluno'))
      .expect(200);
    expect(JSON.stringify(depois.body)).toContain(cursoId);
  });

  it('F3.10: editar curso aprovado não tira do ar', async () => {
    await request(app.getHttpServer())
      .put(`/painel/cursos/${cursoId}`)
      .set(como('professor'))
      .send({ ...fichaValida, titulo: 'Fisiologia do movimento (revisado)' })
      .expect(200);

    const linha = await prisma.course.findUniqueOrThrow({ where: { id: cursoId } });
    expect(linha.status).toBe('APROVADO');
    expect(linha.statusDoPendente).toBe('EM_REVISAO');
    // O aluno continua vendo o título publicado, e não o que espera revisão.
    expect(linha.titulo).toBe('Fisiologia do movimento');

    const doAluno = await request(app.getHttpServer())
      .get('/aprender/cursos')
      .set(como('aluno'))
      .expect(200);
    expect(JSON.stringify(doAluno.body)).not.toContain('(revisado)');
  });

  it('F3.10: aprovada a edição, o título novo entra no ar', async () => {
    await request(app.getHttpServer())
      .post(`/painel/cursos/${cursoId}/aprovacao`)
      .set(como('master'))
      .expect(201);

    const linha = await prisma.course.findUniqueOrThrow({ where: { id: cursoId } });
    expect(linha.titulo).toBe('Fisiologia do movimento (revisado)');
    expect(linha.statusDoPendente).toBeNull();

    const aulas = await prisma.lesson.findMany({ where: { cursoId }, orderBy: { ordem: 'asc' } });
    expect(aulas.map((aula) => aula.titulo)).toEqual([
      'O que é fáscia',
      'Como o movimento age nela',
    ]);
  });

  it('EDU-02: PUT de aulas reordena sem reenviar o conteúdo', async () => {
    const aulas = await prisma.lesson.findMany({ where: { cursoId }, orderBy: { ordem: 'asc' } });
    const invertida = [aulas[1]!.id, aulas[0]!.id];

    await request(app.getHttpServer())
      .put(`/painel/cursos/${cursoId}/aulas`)
      .set(como('professor'))
      .send({ ids: invertida })
      .expect(200);

    const depois = await prisma.lesson.findMany({ where: { cursoId }, orderBy: { ordem: 'asc' } });
    expect(depois.map((aula) => aula.id)).toEqual(invertida);
  });

  it('a fila de revisão soma os quatro tipos', async () => {
    const novo = await criar({ ...fichaValida, titulo: 'Curso na fila' }).expect(201);
    criados.push(novo.body.id as string);

    await request(app.getHttpServer())
      .post(`/painel/cursos/${novo.body.id}/revisao`)
      .set(como('professor'))
      .expect(201);

    const fila = await request(app.getHttpServer())
      .get('/painel/fila')
      .set(como('master'))
      .expect(200);

    expect(fila.body.map((item: { tipo: string }) => item.tipo)).toContain('curso');
    const item = fila.body.find((linha: { id: string }) => linha.id === novo.body.id);
    expect(item.titulo).toBe('Curso na fila');
  });

  it('ADM-10: nenhuma rota de curso devolve dado de aluno', async () => {
    const resposta = await request(app.getHttpServer())
      .get('/painel/cursos')
      .set(como('professor'))
      .expect(200);

    expect(JSON.stringify(resposta.body)).not.toMatch(/condic|checkin|dosha|alergi/i);
  });

  it('recusa ficha sem título e tema fora da lista', async () => {
    await criar({ ...fichaValida, titulo: 'ab' }).expect(400);
    await criar({ ...fichaValida, tema: 'culinaria-molecular' }).expect(400);
    await criar({ ...fichaValida, aulas: [{ titulo: 'Sem tipo', tipo: 'holograma' }] }).expect(400);
  });

  it('o professor não mexe no curso de outro', async () => {
    const outro = await criar({ ...fichaValida, titulo: 'Curso do master' }, 'master').expect(201);
    criados.push(outro.body.id as string);

    await request(app.getHttpServer())
      .get(`/painel/cursos/${outro.body.id}`)
      .set(como('professor'))
      .expect(403);
  });
});
