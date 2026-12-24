import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearConfigDoMotor } from './../src/comum/semear-config-do-motor.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Duas pessoas salvando os pesos do motor ao mesmo tempo (ADM-08).
 *
 * Este arquivo roda sozinho, pelo `vitest.config.disputa.ts`: ele prende no
 * banco a linha da versão vigente, que todas as outras suítes leem, e junto
 * com elas derrubava um worker a cada três execuções.
 */
describe('Painel · pesos do motor, duas gravações ao mesmo tempo (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const email = `disputa-admin-${marca}@life.local`;
  const criadas: string[] = [];
  let token = '';

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();

    prisma = app.get(PrismaService);
    await semearConfigDoMotor(prisma);

    const conta = await criarContaVerificada(app, {
      nome: 'Admin da disputa',
      email,
      senha: 'segredo123',
    });
    token = conta.accessToken;
    await prisma.user.update({ where: { email }, data: { papel: 'ADMIN' } });
  });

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
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  async function salvar(corpo: object) {
    const resposta = await request(app.getHttpServer())
      .post('/painel/motor/config')
      .set({ Authorization: `Bearer ${token}` })
      .send(corpo);
    if (resposta.status === 201) criadas.push(resposta.body.versao as string);
    return resposta;
  }

  describe('ADM-08: duas gravações ao mesmo tempo', () => {
    it('nenhuma volta erro, e nenhuma edição some', async () => {
      // Os dois lados leem a mesma versão vigente como base e calculam o mesmo
      // número de versão. Sem nova tentativa, o segundo bate no índice único
      // (da versão ou da única vigente) e vira 500; e a edição do primeiro
      // desaparece da vigente sem ninguém ser avisado.
      //
      // Dois, que é o caso real de dois admins salvando junto: mais do que
      // isso prende a linha vigente tempo bastante para atrapalhar as outras
      // suítes, que rodam em paralelo contra este mesmo banco.
      const respostas = await Promise.all([
        salvar({ jornada: { sessoesPadrao: 4 } }),
        salvar({ demandaMaximaConservadora: 3 }),
      ]);

      expect(respostas.map((resposta) => resposta.status)).toEqual([201, 201]);

      const vigente = await prisma.engineConfigVersion.findFirst({ where: { vigente: true } });
      const config = vigente?.config as Record<string, Record<string, number> | number>;
      expect((config.jornada as Record<string, number>).sessoesPadrao).toBe(4);
      expect(config.demandaMaximaConservadora).toBe(3);
    });
  });
});
