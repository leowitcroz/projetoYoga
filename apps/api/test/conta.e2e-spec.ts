import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Caminho completo da conta: cadastro com as respostas do onboarding,
 * login, sessão e as regras de privacidade dos dados de saúde.
 */
describe('Conta e onboarding (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  // E-mail novo a cada execução, para o teste não brigar com o banco local.
  const marca = Date.now();
  const email = `teste-${marca}@life.local`;
  const emailSemSaude = `teste-${marca}-b@life.local`;
  const senha = 'segredo123';

  const cadastro = {
    nome: 'Júlia de Teste',
    email,
    telefone: '(11) 91234-5678',
    senha,
    aceitePrivacidade: true,
    aceiteSaude: true,
    onboarding: {
      objetivoPrincipal: 'sono',
      objetivosSecundarios: ['estresse'],
      experiencia: { geral: 'comecando' },
      constituicao: 'vata',
      estilos: ['Hatha'],
      temas: ['Meditação'],
      horarioPreferido: 'manha',
      passoConcluido: 5,
    },
    saude: { condicoes: ['ansiedade'] },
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
    await prisma.user.deleteMany({ where: { email: { in: [email, emailSemSaude] } } });
    await app.close();
  });

  it('cadastra e pede a confirmação do e-mail (AUTH-01, AUTH-02)', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/auth/registro')
      .send(cadastro)
      .expect(201);

    // Sem confirmar o e-mail não há sessão: ninguém entra só por se cadastrar.
    expect(resposta.body.precisaVerificarEmail).toBe(true);
    expect(resposta.body.accessToken).toBeUndefined();
    // A resposta nunca devolve a senha nem os dados de saúde.
    expect(JSON.stringify(resposta.body)).not.toContain('segredo123');
    expect(JSON.stringify(resposta.body)).not.toContain('ansiedade');

    // Daqui para a frente, os testes falam de quem já confirmou.
    await prisma.user.update({
      where: { email },
      data: { emailVerificadoEm: new Date() },
    });
  });

  it('recusa e-mail repetido', async () => {
    await request(app.getHttpServer()).post('/auth/registro').send(cadastro).expect(409);
  });

  it('recusa cadastro sem aceitar a política (PRIV-01)', async () => {
    await request(app.getHttpServer())
      .post('/auth/registro')
      .send({ ...cadastro, email: emailSemSaude, aceitePrivacidade: false })
      .expect(400);
  });

  it('guarda a senha só como hash', async () => {
    const usuario = await prisma.user.findUnique({ where: { email } });

    expect(usuario?.senhaHash).toBeTruthy();
    expect(usuario?.senhaHash).not.toContain(senha);
    expect(usuario?.senhaHash.startsWith('$argon2')).toBe(true);
  });

  it('entra com e-mail e senha e recusa senha errada (AUTH-03)', async () => {
    const certo = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, senha })
      .expect(200);
    expect(certo.body.accessToken).toBeTruthy();

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, senha: 'outra-senha' })
      .expect(401);
  });

  it('responde igual para e-mail que não existe', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: `nao-existe-${marca}@life.local`, senha })
      .expect(401);

    expect(resposta.body.message).toBe('E-mail ou senha incorretos');
  });

  /**
   * Um login só para todos os testes que apenas precisam de um token.
   *
   * O `POST /auth/login` tem limite de 10 por 15 minutos (F2.7, SEG-R01): uma
   * suíte que loga de novo a cada teste cresce até esbarrar no próprio
   * limitador, e o que quebra não é o teste novo — é o que vier depois dele.
   */
  let tokenCompartilhado = '';
  async function entrar(): Promise<string> {
    if (!tokenCompartilhado) {
      const login = await request(app.getHttpServer()).post('/auth/login').send({ email, senha });
      tokenCompartilhado = login.body.accessToken as string;
    }
    return tokenCompartilhado;
  }

  it('devolve as respostas do onboarding para quem está logado', async () => {
    const token = await entrar();

    const perfil = await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(perfil.body.objetivoPrincipal).toBe('sono');
    expect(perfil.body.horarioPreferido).toBe('manha');
    // Mesmo com consentimento, saúde não vem junto do perfil.
    expect(JSON.stringify(perfil.body)).not.toContain('ansiedade');
  });

  it('EU-04: o perfil inteiro pode ser trocado depois do cadastro', async () => {
    const token = await entrar();

    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({
        objetivoPrincipal: 'estresse',
        objetivosSecundarios: ['mobilidade'],
        experiencia: { asanas: 'regular', pranayama: 'basico' },
        estilos: ['Yin Yoga'],
        temas: ['Filosofia'],
        horarioPreferido: 'noite',
        frequenciaDesejada: 4,
      })
      .expect(200);

    const perfil = await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(perfil.body.objetivoPrincipal).toBe('estresse');
    expect(perfil.body.frequenciaDesejada).toBe(4);
    expect(perfil.body.experiencia).toMatchObject({ asanas: 'regular' });
  });

  it('EU-06: a escolha de lembretes fica guardada no perfil', async () => {
    const token = await entrar();

    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({ lembretes: { ativo: true, hora: '06:30', dias: [1, 3, 5] } })
      .expect(200);

    const perfil = await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(perfil.body.lembretes).toEqual({ ativo: true, hora: '06:30', dias: [1, 3, 5] });
  });

  it('EU-06: hora e dias fora do formato são recusados', async () => {
    const token = await entrar();

    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({ lembretes: { ativo: true, hora: '25:00', dias: [1] } })
      .expect(400);

    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({ lembretes: { ativo: true, hora: '07:00', dias: [0, 8] } })
      .expect(400);
  });

  it('JOR-002: meta semanal fora de 1 a 7 é recusada', async () => {
    const token = await entrar();

    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({ frequenciaDesejada: 0 })
      .expect(400);

    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({ frequenciaDesejada: 9 })
      .expect(400);
  });

  it('EU-04: quem consentiu consegue reler as condições que marcou', async () => {
    const token = await entrar();

    const saude = await request(app.getHttpServer())
      .get('/onboarding/saude')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(saude.body.condicoes).toContain('ansiedade');
  });

  it('não deixa entrar sem token', async () => {
    await request(app.getHttpServer()).get('/onboarding').expect(401);
    await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', 'Bearer token-inventado')
      .expect(401);
  });

  it('troca o refresh por uma sessão nova e invalida o antigo', async () => {
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email, senha });
    const refreshToken = login.body.refreshToken as string;

    await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken }).expect(200);
    // O mesmo refresh não serve duas vezes.
    await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken }).expect(401);
  });

  it('logout derruba a sessão daquele aparelho', async () => {
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email, senha });
    const refreshToken = login.body.refreshToken as string;

    await request(app.getHttpServer()).post('/auth/logout').send({ refreshToken }).expect(204);
    await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken }).expect(401);
  });

  it('só aceita dados de saúde com consentimento de saúde (ONB-03)', async () => {
    const conta = await criarContaVerificada(app, {
      nome: cadastro.nome,
      email: emailSemSaude,
      senha,
      aceiteSaude: false,
      saude: { condicoes: ['gestacao'] },
    });

    const token = conta.accessToken;
    await request(app.getHttpServer())
      .put('/onboarding/saude')
      .set('Authorization', `Bearer ${token}`)
      .send({ condicoes: ['gestacao'] })
      .expect(403);

    // E ler também é uso: sem consentimento, nem a lista vazia sai. Devolver
    // `[]` seria afirmar algo sobre a saúde de quem não autorizou.
    await request(app.getHttpServer())
      .get('/onboarding/saude')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);

    // E o que veio no cadastro sem consentimento também não foi gravado.
    const usuario = await prisma.user.findUnique({
      where: { email: emailSemSaude },
      include: { saude: true },
    });
    expect(usuario?.saude).toBeNull();
  });
});
