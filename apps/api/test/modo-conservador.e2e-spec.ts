import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearCatalogo } from './semear-catalogo.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Quem pulou a parte de saúde (MOT-12, ONB-03).
 *
 * O ONB-03 dá a opção de pular, e manda que quem pula entre no **modo
 * conservador**. Sem isso, não responder nada seria tratado como "não tenho
 * condição nenhuma" — o oposto do seguro, e justamente para a pessoa de quem
 * menos sabemos. O motor implementa a regra desde a Fase 1; este teste
 * prova que o caminho de quem pula chega até lá.
 */
describe('Modo conservador (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const email = `conservador-${marca}@life.local`;
  const hoje = '2026-09-28';
  let token = '';

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);

    await semearCatalogo(prisma);

    // Sem `aceiteSaude` e sem `saude`: é exatamente o que o botão "Pular" da
    // tela de saúde produz hoje.
    const conta = await criarContaVerificada(app, {
      nome: 'Quem pulou a saúde',
      email,
      senha: 'segredo123',
      onboarding: {
        objetivoPrincipal: 'estresse',
        objetivosSecundarios: ['sono'],
        experiencia: { asanas: 'comecando', pranayama: 'comecando', nidra: 'comecando' },
        estilos: ['Hatha'],
        passoConcluido: 5,
      },
    });

    token = conta.accessToken;

    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${token}`)
      .send({
        dia: hoje,
        sono: 'bom',
        energia: 'alta',
        corpo: 'disposto',
        dor: 'nenhuma',
        estresse: 'tranquilo',
        digestao: 'normal',
        humor: 'equilibrado',
        tempo: 60,
      })
      .expect(200);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('MOT-12: sem consentimento de saúde, não oferece prática invertida', async () => {
    // Invertida sem saber nada sobre pressão, glaucoma ou gestação é o risco
    // que o modo conservador existe para não correr.
    const resposta = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(resposta.body.principal).toBeDefined();
    expect(resposta.body.principal.conteudo.invertida).toBeFalsy();
    expect(resposta.body.alternativa?.conteudo?.invertida).toBeFalsy();
  });

  it('MOT-12: sem consentimento de saúde, segura a demanda física', async () => {
    // Mesmo com energia alta e 60 minutos disponíveis: o teto é o
    // `demandaMaximaConservadora` da configuração vigente, que é 2 na v1.
    const resposta = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const vigente = await prisma.engineConfigVersion.findFirst({ where: { vigente: true } });
    const teto = (vigente?.config as { demandaMaximaConservadora?: number })
      ?.demandaMaximaConservadora;

    expect(teto).toBeGreaterThan(0);
    expect(resposta.body.principal.conteudo.demandaFisica).toBeLessThanOrEqual(teto as number);
  });
});
