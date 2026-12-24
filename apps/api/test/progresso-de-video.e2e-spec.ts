import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearCursos } from './../src/aprender/semear-cursos.js';
import { semearCatalogo } from './semear-catalogo.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Assistir dentro do app (EDU-07, e a parte do PRA-03 que é do servidor).
 *
 * O que estes testes protegem: o progresso é de cada pessoa, a conclusão
 * automática acontece exatamente aos 90% e em lugar nenhum antes disso, a
 * retomada nunca devolve o último quadro, e "Continuar assistindo" não mostra
 * o que já foi concluído.
 */
describe('Progresso de vídeo (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  let token = '';
  let usuarioId = '';
  let tokenDoOutro = '';
  let idDoOutro = '';
  const emails: string[] = [];

  /** A primeira aula do CURSO-001, que o seed cria com vídeo. */
  const AULA = 'CURSO-001-A01';
  const OUTRA = 'CURSO-001-A02';

  async function aluno(nome: string) {
    const email = `progresso-${nome}-${marca}@life.local`;
    emails.push(email);
    return criarContaVerificada(app, { nome, email });
  }

  /**
   * Devolve a pessoa ao estado de quem nunca assistiu nada.
   *
   * Uma conta nova por teste seria mais limpo de ler, mas o limitador de
   * requisições do cadastro (SEG) recusa a décima — e com razão. Duas contas
   * e um `delete` dão o mesmo isolamento sem furar a própria defesa.
   */
  async function zerar(quem = usuarioId) {
    await prisma.videoProgress.deleteMany({ where: { userId: quem } });
    await prisma.lessonEvent.deleteMany({ where: { userId: quem } });
  }

  function pedir(caminho: string, quem = token) {
    return request(app.getHttpServer()).get(caminho).set('Authorization', `Bearer ${quem}`);
  }

  /** `object` e não um tipo certo: há testes que mandam corpo errado de propósito. */
  function salvar(aula: string, corpo: object, quem = token) {
    return request(app.getHttpServer())
      .patch(`/aprender/aulas/${aula}/progresso`)
      .set('Authorization', `Bearer ${quem}`)
      .send(corpo);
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

    await semearCursos(prisma);
    // O catálogo de práticas vem junto porque o bloco do PRA-03 lê
    // `GET /catalogo`. Antes isto não estava aqui e a suíte passava de
    // carona na semeadura de `catalogo.e2e-spec.ts`, que roda em paralelo:
    // funcionava quando aquela terminava primeiro e quebrava quando não.
    await semearCatalogo(prisma);

    const conta = await aluno('principal');
    token = conta.accessToken;
    usuarioId = conta.id;

    const segunda = await aluno('segunda');
    tokenDoOutro = segunda.accessToken;
    idDoOutro = segunda.id;
  });

  beforeEach(async () => {
    await zerar();
    await zerar(idDoOutro);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await app.close();
  });

  describe('o seed dá ao player o que tocar', () => {
    it('a aula de vídeo tem mídia cadastrada', async () => {
      const resposta = await pedir(`/aprender/aulas/${AULA}`).expect(200);

      expect(resposta.body.videoProvedor).toBe('direto');
      expect(resposta.body.videoId).toMatch(/^https:\/\/.+\.mp4$/);
    });

    it('aula de leitura não recebe vídeo', async () => {
      const leitura = await prisma.lesson.findFirst({
        where: { tipo: 'texto', curso: { status: 'APROVADO' } },
        select: { videoId: true, videoProvedor: true },
      });

      expect(leitura?.videoId).toBeNull();
      expect(leitura?.videoProvedor).toBeNull();
    });
  });

  describe('guardar e retomar', () => {
    it('aula nunca aberta volta zerada, não nula', async () => {
      const resposta = await pedir(`/aprender/aulas/${OUTRA}`).expect(200);

      expect(resposta.body.progresso).toEqual({
        retomarEm: 0,
        segundosVistos: 0,
        duracaoSeg: 0,
      });
    });

    it('guarda onde parou e retoma alguns segundos antes', async () => {
      const salvo = await salvar(AULA, { segundos: 300, duracao: 600 }).expect(200);

      expect(salvo.body.progresso.segundosVistos).toBe(300);
      expect(salvo.body.concluida).toBe(false);
      // Volta um pouco atrás: ninguém retoma no milissegundo em que saiu.
      expect(salvo.body.progresso.retomarEm).toBeLessThan(300);
      expect(salvo.body.progresso.retomarEm).toBeGreaterThan(290);

      const detalhe = await pedir(`/aprender/aulas/${AULA}`).expect(200);
      expect(detalhe.body.progresso.segundosVistos).toBe(300);
    });

    it('salvar de novo substitui, não acumula linha', async () => {
      await salvar(AULA, { segundos: 320, duracao: 600 }).expect(200);

      const linhas = await prisma.videoProgress.count({ where: { userId: usuarioId } });
      expect(linhas).toBe(1);
    });

    it('arredonda o tempo fracionado que o player manda', async () => {
      const salvo = await salvar(AULA, { segundos: 123.87, duracao: 600 }).expect(200);
      expect(salvo.body.progresso.segundosVistos).toBe(123);
    });

    it('não deixa o tempo passar da duração', async () => {
      const salvo = await salvar(OUTRA, { segundos: 9000, duracao: 600 }).expect(200);
      expect(salvo.body.progresso.segundosVistos).toBe(600);
    });

    it('recusa tempo negativo', async () => {
      await salvar(AULA, { segundos: -10, duracao: 600 }).expect(400);
    });

    it('recusa corpo sem os campos', async () => {
      await salvar(AULA, {}).expect(400);
    });

    it('recusa campo que não é nosso', async () => {
      await salvar(AULA, { segundos: 10, duracao: 600, concluida: true }).expect(400);
    });

    it('não grava progresso de aula que não existe', async () => {
      await salvar('NAO-EXISTE', { segundos: 10, duracao: 600 }).expect(404);
    });

    it('não grava progresso de curso em rascunho', async () => {
      const rascunho = await prisma.course.create({
        data: { id: `CURSO-RASCUNHO-${marca}`, titulo: 'Oculto', tema: 'yoga' },
      });
      const escondida = await prisma.lesson.create({
        data: { id: `AULA-OCULTA-${marca}`, cursoId: rascunho.id, titulo: 'Oculta', ordem: 1 },
      });

      try {
        await salvar(escondida.id, { segundos: 10, duracao: 600 }).expect(404);
      } finally {
        await prisma.course.delete({ where: { id: rascunho.id } });
      }
    });

    it('o progresso é de cada pessoa', async () => {
      await salvar(AULA, { segundos: 300, duracao: 600 }).expect(200);

      const resposta = await pedir(`/aprender/aulas/${AULA}`, tokenDoOutro).expect(200);
      expect(resposta.body.progresso.segundosVistos).toBe(0);
    });
  });

  describe('a regra dos 90%', () => {
    it('um segundo antes dos 90% não conclui', async () => {
      const salvo = await salvar(AULA, { segundos: 539, duracao: 600 });

      expect(salvo.status).toBe(200);
      expect(salvo.body.concluida).toBe(false);
    });

    it('nos 90% conclui sozinho', async () => {
      const salvo = await salvar(AULA, { segundos: 540, duracao: 600 });

      expect(salvo.body.concluida).toBe(true);

      const detalhe = await pedir(`/aprender/aulas/${AULA}`).expect(200);
      expect(detalhe.body.concluida).toBe(true);
    });

    /**
     * O defeito que esta regra existe para impedir: enquanto os metadados do
     * vídeo não chegam, o player informa duração zero. Tratada como real, ela
     * concluiria a aula no primeiro envio, porque 0 >= 0 × 0,9.
     */
    it('duração desconhecida não conclui nada', async () => {
      const salvo = await salvar(AULA, { segundos: 0, duracao: 0 });

      expect(salvo.body.concluida).toBe(false);
    });

    it('quem concluiu assistindo conta no progresso do curso', async () => {
      await salvar(AULA, { segundos: 595, duracao: 600 }).expect(200);

      const curso = await pedir('/aprender/cursos/CURSO-001').expect(200);
      expect(curso.body.concluidas).toBe(1);
    });

    it('quem já viu até o fim recomeça do zero, não no último quadro', async () => {
      const salvo = await salvar(AULA, { segundos: 600, duracao: 600 });

      expect(salvo.body.progresso.retomarEm).toBe(0);
    });
  });

  describe('marcar e desmarcar (EDU-02)', () => {
    it('marcar duas vezes não desmarca', async () => {
      for (let vez = 0; vez < 2; vez += 1) {
        await request(app.getHttpServer())
          .post(`/aprender/aulas/${AULA}/conclusao`)
          .set('Authorization', `Bearer ${token}`)
          .expect(200);
      }

      const detalhe = await pedir(`/aprender/aulas/${AULA}`).expect(200);
      expect(detalhe.body.concluida).toBe(true);
    });

    it('desmarcar volta atrás e pode ser repetido', async () => {
      await request(app.getHttpServer())
        .post(`/aprender/aulas/${AULA}/conclusao`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      for (let vez = 0; vez < 2; vez += 1) {
        await request(app.getHttpServer())
          .delete(`/aprender/aulas/${AULA}/conclusao`)
          .set('Authorization', `Bearer ${token}`)
          .expect(200);
      }

      const detalhe = await pedir(`/aprender/aulas/${AULA}`).expect(200);
      expect(detalhe.body.concluida).toBe(false);
    });

    /** Desmarcar apaga a conclusão, não o ponto onde a pessoa parou. */
    it('desmarcar preserva o progresso do vídeo', async () => {
      await salvar(AULA, { segundos: 580, duracao: 600 }).expect(200);
      await request(app.getHttpServer())
        .delete(`/aprender/aulas/${AULA}/conclusao`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const detalhe = await pedir(`/aprender/aulas/${AULA}`).expect(200);
      expect(detalhe.body.concluida).toBe(false);
      expect(detalhe.body.progresso.segundosVistos).toBe(580);
    });
  });

  describe('próxima aula', () => {
    it('a aula aponta a seguinte do mesmo curso', async () => {
      const resposta = await pedir(`/aprender/aulas/${AULA}`).expect(200);

      expect(resposta.body.proximaAula.id).toBe(OUTRA);
      expect(resposta.body.proximaAula.ordem).toBe(2);
    });

    it('a última aula do curso não aponta nada', async () => {
      const ultima = await prisma.lesson.findFirst({
        where: { cursoId: 'CURSO-001' },
        orderBy: { ordem: 'desc' },
        select: { id: true },
      });

      const resposta = await pedir(`/aprender/aulas/${ultima?.id}`).expect(200);
      expect(resposta.body.proximaAula).toBeNull();
    });
  });

  describe('continuar assistindo (EDU-07)', () => {
    it('quem nunca assistiu nada recebe lista vazia', async () => {
      const resposta = await pedir('/aprender/continuar-assistindo').expect(200);

      expect(resposta.body).toEqual([]);
    });

    it('mostra a aula começada, com onde parou', async () => {
      await salvar(AULA, { segundos: 120, duracao: 600 }).expect(200);

      const resposta = await pedir('/aprender/continuar-assistindo').expect(200);

      expect(resposta.body).toHaveLength(1);
      expect(resposta.body[0].id).toBe(AULA);
      expect(resposta.body[0].progresso.segundosVistos).toBe(120);
      expect(resposta.body[0].curso.id).toBe('CURSO-001');
    });

    it('aula concluída sai da lista', async () => {
      await salvar(AULA, { segundos: 120, duracao: 600 }).expect(200);
      await request(app.getHttpServer())
        .post(`/aprender/aulas/${AULA}/conclusao`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const resposta = await pedir('/aprender/continuar-assistindo').expect(200);
      expect(resposta.body).toEqual([]);
    });

    it('a mais recente vem primeiro', async () => {
      await salvar(AULA, { segundos: 60, duracao: 600 }).expect(200);
      await salvar(OUTRA, { segundos: 60, duracao: 600 }).expect(200);

      const resposta = await pedir('/aprender/continuar-assistindo').expect(200);
      expect(resposta.body.map((aula: { id: string }) => aula.id)).toEqual([OUTRA, AULA]);
    });
  });

  describe('o vídeo da prática (PRA-03)', () => {
    it('a ficha da prática traz onde a pessoa parou', async () => {
      const lista = await pedir('/catalogo?duracaoMax=90').expect(200);
      const pratica = lista.body[0];
      // Sem isto, um catálogo vazio vira "Cannot read properties of undefined"
      // e esconde a causa: o que falta é o dado, não o endpoint.
      expect(pratica, 'o catálogo precisa ter prática para este teste').toBeDefined();

      await request(app.getHttpServer())
        .patch(`/catalogo/${pratica.id}/progresso`)
        .set('Authorization', `Bearer ${token}`)
        .send({ segundos: 200, duracao: 1200 })
        .expect(200);

      const detalhe = await pedir(`/catalogo/${pratica.id}`).expect(200);
      expect(detalhe.body.progresso.segundosVistos).toBe(200);
    });

    /**
     * Prática não conclui sozinha: isso gravaria um `PracticeEvent`, que é o
     * histórico de onde o motor tira as recomendações, e ele vem junto do
     * feedback pós-prática do PRA-05 (F4.13).
     */
    it('chegar ao fim da prática não grava evento para o motor', async () => {
      const lista = await pedir('/catalogo?duracaoMax=90', tokenDoOutro).expect(200);
      const pratica = lista.body[0];
      expect(pratica, 'o catálogo precisa ter prática para este teste').toBeDefined();

      await request(app.getHttpServer())
        .patch(`/catalogo/${pratica.id}/progresso`)
        .set('Authorization', `Bearer ${tokenDoOutro}`)
        .send({ segundos: 1200, duracao: 1200 })
        .expect(200);

      const eventos = await prisma.practiceEvent.count({ where: { userId: idDoOutro } });
      expect(eventos).toBe(0);
    });

    it('não grava progresso de prática que não existe', async () => {
      await request(app.getHttpServer())
        .patch('/catalogo/NAO-EXISTE/progresso')
        .set('Authorization', `Bearer ${token}`)
        .send({ segundos: 10, duracao: 600 })
        .expect(404);
    });
  });

  it('nada disso abre sem estar logado', async () => {
    await request(app.getHttpServer()).get('/aprender/continuar-assistindo').expect(401);
    await request(app.getHttpServer())
      .patch(`/aprender/aulas/${AULA}/progresso`)
      .send({ segundos: 10, duracao: 600 })
      .expect(401);
  });
});
