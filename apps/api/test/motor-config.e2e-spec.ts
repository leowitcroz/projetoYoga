import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearConfigDoMotor } from './../src/comum/semear-config-do-motor.js';
import { semearCatalogo } from './semear-catalogo.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Os pesos do motor pelo painel (ADM-08).
 *
 * Toda alteração cria uma versão nova; nenhuma reescreve a anterior. É o que
 * permite voltar atrás e o que faz a recomendação registrar com que
 * configuração foi tomada.
 */
describe('Painel · pesos do motor (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const contas = {
    professor: `motor-prof-${marca}@life.local`,
    master: `motor-master-${marca}@life.local`,
    admin: `motor-admin-${marca}@life.local`,
  };
  const tokens: Record<string, string> = {};
  const criadas: string[] = [];
  const emailDoAluno = `motor-aluno-${marca}@life.local`;
  let tokenDoAluno = '';
  let idDoAluno = '';
  const dia = '2026-12-24';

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

    await semearConfigDoMotor(prisma);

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
    await prisma.user.update({ where: { email: contas.admin }, data: { papel: 'ADMIN' } });

    // Uma aluna com check-in, para medir o efeito da configuração no `/hoje`.
    await semearCatalogo(prisma);
    const aluna = await criarContaVerificada(app, {
      nome: 'Aluna do motor',
      email: emailDoAluno,
      senha: 'segredo123',
      aceiteSaude: true,
      onboarding: {
        objetivoPrincipal: 'estresse',
        objetivosSecundarios: ['sono'],
        experiencia: { asanas: 'comecando', pranayama: 'comecando', nidra: 'comecando' },
        estilos: ['Hatha'],
        passoConcluido: 5,
      },
      saude: { condicoes: [] },
    });
    tokenDoAluno = aluna.accessToken;
    idDoAluno = aluna.id;

    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${tokenDoAluno}`)
      .send({
        dia,
        sono: 'ruim',
        energia: 'baixa',
        corpo: 'cansado',
        dor: 'nenhuma',
        estresse: 'alto',
        digestao: 'normal',
        humor: 'oscilando',
        tempo: 20,
      })
      .expect(200);
  });

  /**
   * As suítes rodam em paralelo contra o mesmo banco, e a versão vigente é
   * global: deixar uma v2 de teste vigente mudaria a recomendação de quem
   * estiver rodando `/hoje` ao lado. A v1 volta a valer logo depois de cada
   * asserção.
   */
  afterEach(async () => {
    await prisma.$transaction([
      prisma.engineConfigVersion.updateMany({
        where: { vigente: true },
        data: { vigente: false },
      }),
      prisma.engineConfigVersion.update({ where: { versao: 'v1' }, data: { vigente: true } }),
    ]);
  });

  afterAll(async () => {
    await prisma.engineConfigVersion.deleteMany({ where: { versao: { in: criadas } } });
    await prisma.user.deleteMany({
      where: { email: { in: [...Object.values(contas), emailDoAluno] } },
    });
    await app.close();
  });

  function como(papel: keyof typeof contas) {
    return { Authorization: `Bearer ${tokens[papel]}` };
  }

  /** Pesos do ranking que somam 100, com `estado` e `objetivoPrincipal` trocados. */
  const pesosTrocados = {
    estado: 25,
    objetivoPrincipal: 30,
    objetivosSecundarios: 10,
    perfil: 10,
    ayurveda: 10,
    preferencias: 10,
    historico: 5,
  };

  async function salvar(corpo: object, token = como('admin')) {
    const resposta = await request(app.getHttpServer())
      .post('/painel/motor/config')
      .set(token)
      .send(corpo);
    if (resposta.status === 201) criadas.push(resposta.body.versao as string);
    return resposta;
  }

  describe('F2.2: a v1 existe no banco', () => {
    it('o seed deixa a v1 vigente, com os pesos da Matriz', async () => {
      const vigente = await prisma.engineConfigVersion.findFirst({ where: { vigente: true } });

      expect(vigente?.versao).toBe('v1');
      const config = vigente?.config as { pesos: Record<string, number>; versao: string };
      expect(config.pesos.estado).toBe(30);
      expect(config.pesos.objetivoPrincipal).toBe(25);
      expect(config.versao).toBe('v1');
    });

    it('semear duas vezes não cria uma segunda v1', async () => {
      await semearConfigDoMotor(prisma);
      expect(await prisma.engineConfigVersion.count({ where: { versao: 'v1' } })).toBe(1);
    });

    it('só uma versão fica vigente', async () => {
      expect(await prisma.engineConfigVersion.count({ where: { vigente: true } })).toBe(1);
    });
  });

  describe('ADM-08: quem pode editar', () => {
    it('professor e master não editam pesos; só o admin', async () => {
      await request(app.getHttpServer())
        .post('/painel/motor/config')
        .set(como('professor'))
        .send({ pesos: pesosTrocados })
        .expect(403);

      await request(app.getHttpServer())
        .post('/painel/motor/config')
        .set(como('master'))
        .send({ pesos: pesosTrocados })
        .expect(403);

      await request(app.getHttpServer()).get('/painel/motor/config').expect(401);
    });

    it('F3.14: a rota de pesos não devolve dado de aluno', async () => {
      const { body } = await request(app.getHttpServer())
        .get('/painel/motor/config')
        .set(como('admin'))
        .expect(200);

      const texto = JSON.stringify(body);
      for (const proibido of ['condicoes', 'regiaoDaDor', 'checkins', 'alergias', '@life.local']) {
        expect(texto, `vazou ${proibido}`).not.toContain(proibido);
      }
    });
  });

  describe('ADM-08: salvar cria versão', () => {
    it('salvar um peso cria uma versão nova e não altera a anterior', async () => {
      const resposta = await salvar({ pesos: pesosTrocados });
      expect(resposta.status).toBe(201);

      expect(resposta.body.versao).toMatch(/^v\d+$/);
      expect(resposta.body.versao).not.toBe('v1');
      expect(resposta.body.vigente).toBe(true);

      const v1 = await prisma.engineConfigVersion.findUniqueOrThrow({ where: { versao: 'v1' } });
      expect((v1.config as { pesos: { estado: number } }).pesos.estado).toBe(30);

      const nova = await prisma.engineConfigVersion.findUniqueOrThrow({
        where: { versao: resposta.body.versao as string },
      });
      const config = nova.config as { pesos: { estado: number }; versao: string };
      expect(config.pesos.estado).toBe(25);
      // O `versao` dentro do Json é o que o motor copia para a auditoria.
      expect(config.versao).toBe(resposta.body.versao);
      expect(nova.baseadaEm).toBe('v1');
    });

    it('o que não foi mandado continua valendo', async () => {
      const resposta = await salvar({ pesos: pesosTrocados });
      const config = (
        await prisma.engineConfigVersion.findUniqueOrThrow({
          where: { versao: resposta.body.versao as string },
        })
      ).config as { seguranca: unknown[]; cozinha: { pesos: { objetivo: number } } };

      // Mandar só os pesos do ranking não pode apagar as regras de segurança
      // nem os pesos da cozinha.
      expect(config.seguranca.length).toBeGreaterThan(10);
      expect(config.cozinha.pesos.objetivo).toBe(40);
    });

    it('o histórico lista da mais nova para a mais velha', async () => {
      await salvar({ pesos: pesosTrocados });

      const { body } = await request(app.getHttpServer())
        .get('/painel/motor/config/versoes')
        .set(como('admin'))
        .expect(200);

      expect(body.length).toBeGreaterThanOrEqual(2);
      const datas = (body as { criadoEm: string }[]).map((linha) =>
        new Date(linha.criadoEm).getTime(),
      );
      expect(datas).toEqual([...datas].sort((um, outro) => outro - um));
    });
  });

  describe('ADM-08: a soma tem de ser 100', () => {
    it('recusa soma 99 e soma 101 no ranking, dizendo a soma encontrada', async () => {
      const menos = await salvar({ pesos: { ...pesosTrocados, historico: 4 } });
      expect(menos.status).toBe(400);
      expect(JSON.stringify(menos.body)).toContain('99');

      const mais = await salvar({ pesos: { ...pesosTrocados, historico: 6 } });
      expect(mais.status).toBe(400);
    });

    it('recusa soma diferente de 100 nos pesos da cozinha', async () => {
      const resposta = await salvar({
        cozinha: { pesos: { objetivo: 40, digestao: 25, ayurveda: 20, horario: 10 } },
      });
      expect(resposta.status).toBe(400);
    });

    it('recusa peso negativo mesmo quando a soma bate', async () => {
      // -50 + 150 + o resto dá 100. A soma não é suficiente: com peso
      // negativo o ranking passa a premiar o contrário do critério.
      const resposta = await salvar({
        pesos: { ...pesosTrocados, estado: -50, objetivoPrincipal: 105 },
      });
      expect(resposta.status).toBe(400);
    });

    it('recusa peso fracionário', async () => {
      const resposta = await salvar({
        pesos: { ...pesosTrocados, estado: 25.5, objetivoPrincipal: 29.5 },
      });
      expect(resposta.status).toBe(400);
    });

    it('MOT-03: recusa penalidade de tempo maior que o peso do estado do dia', async () => {
      // Decisão de 29/09, na seção 12: "a qualidade tem que vencer o tempo".
      // Com a penalidade acima do peso do estado, quem está cansado e escolheu
      // 60 minutos deixa de receber a prática suave de 30 e passa a receber
      // uma longa e pesada — as duas somas continuam 100 e ninguém percebe.
      const resposta = await salvar({ tempo: { penalidadeMaxima: 60 } });
      expect(resposta.status).toBe(400);
      expect(resposta.body.message).toMatch(/estado do dia/i);
    });

    it('MOT-03: aceita a penalidade abaixo do peso do estado', async () => {
      const resposta = await salvar({ tempo: { penalidadeMaxima: 20 } });
      expect(resposta.status).toBe(201);
    });

    it('nenhuma das recusas cria versão', async () => {
      const antes = await prisma.engineConfigVersion.count();
      await salvar({ pesos: { ...pesosTrocados, historico: 4 } });
      expect(await prisma.engineConfigVersion.count()).toBe(antes);
    });
  });

  describe('ADM-08: o banco garante uma só versão vigente', () => {
    it('recusa uma segunda linha vigente', async () => {
      // O índice parcial que garante isto é SQL cru na migração: o Prisma não
      // sabe declará-lo, e o `schema.prisma` traz só `@@index([vigente])`. Se
      // um `migrate dev` futuro o apagar como se fosse diferença de esquema,
      // `vigente()` passa a devolver qualquer uma das linhas, e a configuração
      // do motor muda de uma requisição para a outra. Este teste é o alarme.
      const intrusa = prisma.engineConfigVersion.create({
        data: {
          versao: `vTESTE-${Date.now()}`,
          config: {},
          vigente: true,
        },
      });

      await expect(intrusa).rejects.toThrow();
    });
  });

  describe('ADM-08: o editor não reescreve as regras', () => {
    it('recusa um corpo que traga as regras de segurança', async () => {
      // SEG-* e EST-* vêm da Matriz Técnica. Deixar o painel reescrever um
      // bloqueio por dor é risco de saúde, e nada no plano pede isso.
      const resposta = await salvar({ seguranca: [] });
      expect(resposta.status).toBe(400);
    });

    it('recusa um corpo que traga as regras de estado', async () => {
      const resposta = await salvar({ estado: [] });
      expect(resposta.status).toBe(400);
    });
  });

  describe('ADM-08: voltar versão', () => {
    it('reverter cria uma versão nova com o conteúdo da antiga', async () => {
      const v2 = await salvar({ pesos: pesosTrocados });
      const nomeDaV2 = v2.body.versao as string;

      const revertida = await request(app.getHttpServer())
        .post('/painel/motor/config/v1/reverter')
        .set(como('admin'))
        .expect(201);
      criadas.push(revertida.body.versao as string);

      expect(revertida.body.versao).not.toBe('v1');
      expect(revertida.body.versao).not.toBe(nomeDaV2);
      expect(revertida.body.vigente).toBe(true);

      const linha = await prisma.engineConfigVersion.findUniqueOrThrow({
        where: { versao: revertida.body.versao as string },
      });
      const config = linha.config as { pesos: { estado: number }; versao: string };

      expect(config.pesos.estado).toBe(30);
      expect(config.versao).toBe(revertida.body.versao);
      expect(linha.baseadaEm).toBe('v1');
    });

    it('reverter para versão que não existe devolve 404', async () => {
      await request(app.getHttpServer())
        .post('/painel/motor/config/v999/reverter')
        .set(como('admin'))
        .expect(404);
    });

    it('professor não reverte', async () => {
      await request(app.getHttpServer())
        .post('/painel/motor/config/v1/reverter')
        .set(como('professor'))
        .expect(403);
    });
  });
  describe('ADM-08: a configuração chega ao motor', () => {
    async function pedirHoje() {
      return request(app.getHttpServer())
        .get(`/hoje?dia=${dia}`)
        .set('Authorization', `Bearer ${tokenDoAluno}`)
        .expect(200);
    }

    it('a recomendação registra a versão que estava vigente', async () => {
      const nova = await salvar({ pesos: pesosTrocados });
      expect(nova.status).toBe(201);

      await pedirHoje();

      const registro = await prisma.recommendation.findFirst({
        where: { userId: idDoAluno, dia },
        orderBy: { criadoEm: 'desc' },
      });

      // A string da versão só existe dentro do Json da linha do banco. Se ela
      // chegou aqui, a configuração do banco chegou ao motor — e não a
      // CONFIG_V1 compilada.
      expect(registro?.versaoConfig).toBe(nova.body.versao);
    });

    it('mudar um parâmetro muda a resposta do /hoje', async () => {
      const antes = await pedirHoje();
      expect(antes.body.jornada.sessoesPorSemana).toBe(3);

      // JOR-002: sem frequência declarada, a meta é a `sessoesPadrao`.
      const nova = await salvar({ jornada: { sessoesPadrao: 6 } });
      expect(nova.status).toBe(201);

      const depois = await pedirHoje();
      expect(depois.body.jornada.sessoesPorSemana).toBe(6);
    });

    it('voltar a versão anterior devolve o comportamento anterior', async () => {
      await salvar({ jornada: { sessoesPadrao: 6 } });
      expect((await pedirHoje()).body.jornada.sessoesPorSemana).toBe(6);

      const revertida = await request(app.getHttpServer())
        .post('/painel/motor/config/v1/reverter')
        .set(como('admin'))
        .expect(201);
      criadas.push(revertida.body.versao as string);

      expect((await pedirHoje()).body.jornada.sessoesPorSemana).toBe(3);
    });
  });
});
