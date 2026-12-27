import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

/**
 * O corpo que o `apps/app` manda de verdade ao criar a conta (AUTH-01).
 *
 * Os outros e2e do cadastro montam um corpo à mão, escolhido para provar a
 * regra que estão testando. Nenhum deles mandava o pacote completo, e por
 * isso o `consentimentoSaude` dentro de `onboarding` passou da Fase 4 até
 * 26/12/2026 derrubando o cadastro no aparelho com **400** — a API valida
 * com `forbidNonWhitelisted`, e campo a mais não é ignorado, é recusa.
 *
 * Este arquivo existe para cobrir exatamente esse buraco: o payload inteiro,
 * campo por campo, como o `servicos/conta.ts` o constrói.
 */
describe('Cadastro com o corpo completo do app (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const email = `app-${marca}@life.local`;
  const emailRecusa = `app-${marca}-b@life.local`;
  const emailSobra = `app-${marca}-c@life.local`;

  /**
   * Todo campo de `RespostasOnboarding` que a API conhece
   * (`apps/app/src/servicos/respostas.ts`), preenchido.
   */
  const onboarding = {
    objetivoPrincipal: 'estresse',
    objetivosSecundarios: ['sono', 'mobilidade'],
    experiencia: { asanas: 'basico', pranayama: 'nunca', meditacao: 'regular' },
    constituicao: 'vata',
    estadoAtual: 'leve',
    estilos: ['Hatha', 'Yin'],
    temas: ['Meditação', 'Filosofia'],
    horarioPreferido: 'manha',
    alergias: ['gluten'],
    alergiasRespondido: true,
    passoConcluido: 6,
  };

  const cadastroDoApp = {
    nome: 'Ana do Aparelho',
    email,
    telefone: '(11) 91234-5678',
    senha: 'segredo123',
    aceitePrivacidade: true,
    aceiteSaude: true,
    onboarding,
    saude: { condicoes: ['ansiedade'], observacoes: 'só no fim do dia' },
  };

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [email, emailRecusa, emailSobra] } },
    });
    await app.close();
  });

  it('aceita o corpo completo que o app monta', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/auth/registro')
      .send(cadastroDoApp)
      .expect(201);

    expect(resposta.body.precisaVerificarEmail).toBe(true);
  });

  it('guarda o consentimento de saúde como consentimento, não por dedução (ONB-03)', async () => {
    const usuario = await prisma.user.findUniqueOrThrow({
      where: { email },
      select: { consentimentos: { select: { tipo: true, aceito: true } } },
    });

    expect(usuario.consentimentos).toContainEqual({ tipo: 'SAUDE', aceito: true });
  });

  it('grava as respostas de saúde, porque houve consentimento', async () => {
    const usuario = await prisma.user.findUniqueOrThrow({
      where: { email },
      select: { saude: { select: { condicoes: true } } },
    });

    expect(usuario.saude?.condicoes).toEqual(['ansiedade']);
  });

  it('guarda o perfil com o que veio do onboarding', async () => {
    const usuario = await prisma.user.findUniqueOrThrow({
      where: { email },
      select: { perfil: { select: { objetivoPrincipal: true, constituicao: true } } },
    });

    expect(usuario.perfil).toMatchObject({ objetivoPrincipal: 'estresse', constituicao: 'vata' });
  });

  it('quem recusou o consentimento tem a recusa registrada e nenhuma saúde gravada', async () => {
    await request(app.getHttpServer())
      .post('/auth/registro')
      .send({
        ...cadastroDoApp,
        email: emailRecusa,
        aceiteSaude: false,
        saude: { condicoes: ['ansiedade'] },
      })
      .expect(201);

    const usuario = await prisma.user.findUniqueOrThrow({
      where: { email: emailRecusa },
      select: {
        saude: { select: { condicoes: true } },
        consentimentos: { select: { tipo: true, aceito: true } },
      },
    });

    expect({
      consentimento: usuario.consentimentos.find((item) => item.tipo === 'SAUDE')?.aceito,
      saude: usuario.saude,
    }).toEqual({ consentimento: false, saude: null });
  });

  it('recusa `consentimentoSaude` dentro de `onboarding` — era este o 400', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/auth/registro')
      .send({
        ...cadastroDoApp,
        email: emailSobra,
        onboarding: { ...onboarding, consentimentoSaude: true },
      })
      .expect(400);

    // A recusa é de propósito: o consentimento viaja como `aceiteSaude`, e
    // aceitá-lo aqui também criaria duas fontes da mesma verdade.
    expect(JSON.stringify(resposta.body)).toContain('consentimentoSaude');
  });
});
