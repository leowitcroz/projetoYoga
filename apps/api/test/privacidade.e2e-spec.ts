import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { PrivacidadeService } from './../src/privacidade/privacidade.service.js';
import { criarContaVerificada } from './conta-de-teste.js';
import { semearCatalogo } from './semear-catalogo.js';

/**
 * Privacidade: registro de acesso (PRIV-03) e exclusão de conta (AUTH-07).
 */
describe('Privacidade (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let privacidade: PrivacidadeService;

  const marca = Date.now();
  const email = `privacidade-${marca}@life.local`;
  let conta: Awaited<ReturnType<typeof criarContaVerificada>>;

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
    privacidade = app.get(PrivacidadeService);

    conta = await criarContaVerificada(app, {
      nome: 'Pessoa Privada',
      email,
      aceiteSaude: true,
      saude: { condicoes: ['ansiedade', 'hipertensao'] },
      onboarding: { objetivoPrincipal: 'sono', passoConcluido: 5 },
    });

    // P-06 — esta conta é a que o teste do AUTH-07 exclui: a anotação precisa
    // existir antes, senão a contagem de zero no fim passaria sozinha.
    await request(app.getHttpServer())
      .put('/eu/anotacoes')
      .set('Authorization', `Bearer ${conta.accessToken}`)
      .send({ dia: '2026-09-28', texto: 'Some comigo quando eu for embora.' })
      .expect(200);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('PRIV-03: o acesso fica registrado com rota, método e quem chamou', async () => {
    await request(app.getHttpServer())
      .get('/auth/eu')
      .set('Authorization', `Bearer ${conta.accessToken}`)
      .expect(200);

    // O registro é gravado sem segurar a resposta; esperamos um instante.
    await new Promise((resolva) => setTimeout(resolva, 300));

    const registro = await prisma.accessLog.findFirst({
      where: { userId: conta.id, rota: '/auth/eu' },
      orderBy: { criadoEm: 'desc' },
    });

    expect(registro).toBeTruthy();
    expect(registro?.metodo).toBe('GET');
  });

  it('PRIV-02: o registro guarda só rota e método, nunca o conteúdo', async () => {
    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${conta.accessToken}`)
      .send({
        dia: '2026-10-01',
        sono: 'ruim',
        energia: 'baixa',
        corpo: 'cansado',
        dor: 'forte',
        regiaoDaDor: 'lombar',
        estresse: 'alto',
        digestao: 'pesada',
        humor: 'abatido',
        tempo: 20,
      })
      .expect(200);

    await new Promise((resolva) => setTimeout(resolva, 300));

    const registros = await prisma.accessLog.findMany({ where: { userId: conta.id } });
    const texto = JSON.stringify(registros);

    // Nada do que a pessoa respondeu pode estar aqui.
    for (const sensivel of ['lombar', 'abatido', 'ansiedade', 'hipertensao']) {
      expect(texto).not.toContain(sensivel);
    }
  });

  it('PRIV-03: o /health não enche a tabela', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
    await new Promise((resolva) => setTimeout(resolva, 200));

    const doHealth = await prisma.accessLog.count({ where: { rota: '/health' } });
    expect(doHealth).toBe(0);
  });

  it('PRIV-03: registro com mais de 6 meses é apagado', async () => {
    const antigo = new Date();
    antigo.setMonth(antigo.getMonth() - 7);

    await prisma.accessLog.create({
      data: { userId: conta.id, rota: '/teste-antigo', metodo: 'GET', criadoEm: antigo },
    });

    await privacidade.apagarRegistrosVencidos();

    const sobrou = await prisma.accessLog.count({ where: { rota: '/teste-antigo' } });
    expect(sobrou).toBe(0);

    // E o que é recente continua lá.
    const recentes = await prisma.accessLog.count({ where: { userId: conta.id } });
    expect(recentes).toBeGreaterThan(0);
  });

  describe('EU-05: os direitos do titular', () => {
    // Conta própria: os testes de AUTH-07 abaixo excluem a conta da suíte, e
    // um teste que depende de uma conta que outro apagou passa ou falha
    // conforme a ordem.
    const emailDoTitular = `titular-${marca}@life.local`;
    const dia = '2026-09-28';
    let titular: Awaited<ReturnType<typeof criarContaVerificada>>;

    beforeAll(async () => {
      await semearCatalogo(prisma);

      titular = await criarContaVerificada(app, {
        nome: 'Quem exerce os direitos',
        email: emailDoTitular,
        aceiteSaude: true,
        saude: { condicoes: ['ansiedade'] },
        onboarding: {
          objetivoPrincipal: 'sono',
          objetivosSecundarios: [],
          experiencia: { asanas: 'comecando' },
          estilos: ['Hatha'],
          constituicao: 'vata',
          alergias: ['gluten'],
          alergiasRespondido: true,
          passoConcluido: 6,
        },
      });

      await request(app.getHttpServer())
        .put('/checkin')
        .set('Authorization', `Bearer ${titular.accessToken}`)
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

      // AYV-02 — o check-in semanal é dado de saúde como os outros: tem de
      // sair no pacote e sumir quando a pessoa manda apagar.
      await request(app.getHttpServer())
        .put('/ayurveda/checkin-semanal')
        .set('Authorization', `Bearer ${titular.accessToken}`)
        .send({ dia, apetite: 'intensa', intestino: 'solto', sinais: ['azia'] })
        .expect(200);

      // P-06 — a anotação é dado do titular: tem de sair no pacote e sumir
      // com a conta.
      await request(app.getHttpServer())
        .put('/eu/anotacoes')
        .set('Authorization', `Bearer ${titular.accessToken}`)
        .send({ dia, texto: 'Escrevi isto para mim.' })
        .expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: emailDoTitular } });
    });

    function comoTitular(caminho: string) {
      return request(app.getHttpServer())
        .get(caminho)
        .set('Authorization', `Bearer ${titular.accessToken}`);
    }

    it('EU-05: baixar meus dados devolve um JSON de anexo', async () => {
      const resposta = await comoTitular('/privacidade/meus-dados').expect(200);

      expect(resposta.headers['content-disposition']).toContain('attachment');
      expect(resposta.body.conta.email).toBe(emailDoTitular);
      expect(resposta.body.checkins).toHaveLength(1);
      expect(resposta.body.saude).toMatchObject({ condicoes: ['ansiedade'], alergias: ['gluten'] });
    });

    it('AYV-02: o pacote traz o check-in semanal, dentro do bloco de saúde', async () => {
      const resposta = await comoTitular('/privacidade/meus-dados').expect(200);

      expect(resposta.body.saude.ayurvedaSemanal).toHaveLength(1);
      expect(resposta.body.saude.ayurvedaSemanal[0]).toMatchObject({ apetite: 'intensa' });
    });

    it('P-06: o pacote traz as minhas anotações', async () => {
      const resposta = await comoTitular('/privacidade/meus-dados').expect(200);

      expect(resposta.body.anotacoes).toHaveLength(1);
      expect(resposta.body.anotacoes[0]).toMatchObject({ texto: 'Escrevi isto para mim.' });
    });

    it('EU-05: o pacote não traz o hash da senha', async () => {
      const resposta = await comoTitular('/privacidade/meus-dados').expect(200);

      expect(JSON.stringify(resposta.body)).not.toMatch(/\$2[aby]\$|senhaHash/);
    });

    it('ninguém baixa os dados de outra pessoa', async () => {
      await request(app.getHttpServer()).get('/privacidade/meus-dados').expect(401);
    });

    it('EU-05: apagar dados de saúde revoga o consentimento e some com as condições', async () => {
      await request(app.getHttpServer())
        .delete('/privacidade/saude')
        .set('Authorization', `Bearer ${titular.accessToken}`)
        .expect(204);

      expect(await prisma.healthProfile.findUnique({ where: { userId: titular.id } })).toBeNull();

      const perfil = await prisma.onboardingProfile.findUnique({ where: { userId: titular.id } });
      // Alergia e constituição moram no perfil, mas são saúde: apagar pela
      // metade seria pior do que não apagar, porque a tela diria que apagou.
      expect(perfil?.alergias).toEqual([]);
      expect(perfil?.constituicao).toBeNull();

      const ultimo = await prisma.consent.findFirst({
        where: { userId: titular.id, tipo: 'SAUDE' },
        orderBy: { criadoEm: 'desc' },
      });
      expect(ultimo?.aceito).toBe(false);
    });

    it('PRIV-01: a conta continua de pé, e o histórico de consentimento também', async () => {
      await comoTitular('/auth/eu').expect(200);

      const todos = await prisma.consent.findMany({
        where: { userId: titular.id, tipo: 'SAUDE' },
      });
      // O aceite do cadastro e a revogação de agora: some o dado, não o
      // registro de que houve consentimento e de que ele foi retirado.
      expect(todos.length).toBeGreaterThanOrEqual(2);
    });

    it('PRIV-01: revogado o consentimento, não dá para gravar saúde de novo', async () => {
      // A revogação é uma linha nova com `aceito: false`. Três serviços
      // procuravam o consentimento mais recente **entre os aceitos**, e por
      // isso encontravam o do cadastro para sempre: quem apagou os dados de
      // saúde voltaria a ter saúde gravada sem consentir de novo.
      await request(app.getHttpServer())
        .put('/onboarding/saude')
        .set('Authorization', `Bearer ${titular.accessToken}`)
        .send({ condicoes: ['ansiedade'] })
        .expect(403);

      await request(app.getHttpServer())
        .get('/onboarding/saude')
        .set('Authorization', `Bearer ${titular.accessToken}`)
        .expect(403);
    });

    it('AYV-02: o check-in semanal de Ayurveda também é apagado', async () => {
      // Foi gravado no `beforeAll` e saiu no pacote baixado no primeiro teste.
      const sobrou = await prisma.ayurvedaWeeklyCheckin.count({ where: { userId: titular.id } });

      expect(sobrou).toBe(0);
    });

    it('MOT-12: depois de apagar a saúde, a recomendação fica conservadora', async () => {
      const resposta = await comoTitular(`/hoje?dia=${dia}`).expect(200);

      expect(resposta.body.auditoria.modoConservador).toBe(true);
    });

    it('Review Focus 1: o pacote baixado depois disso não traz saúde nenhuma', async () => {
      const resposta = await comoTitular('/privacidade/meus-dados').expect(200);

      expect(resposta.body.saude).toBeNull();
      expect(JSON.stringify(resposta.body)).not.toMatch(/ansiedade|gluten|vata/);
    });

    it('P-06: apagar os dados de saúde não apaga o que a pessoa escreveu', async () => {
      // A anotação não é condição nem leitura ayurvédica: quem revoga o
      // consentimento de saúde não perde o próprio diário.
      const resposta = await comoTitular('/privacidade/meus-dados').expect(200);

      expect(resposta.body.anotacoes).toHaveLength(1);
    });
  });

  it('AUTH-07: excluir a conta apaga a pessoa e tudo o que é dela', async () => {
    await request(app.getHttpServer())
      .delete('/auth/conta')
      .set('Authorization', `Bearer ${conta.accessToken}`)
      .expect(204);

    expect(await prisma.user.findUnique({ where: { id: conta.id } })).toBeNull();
    expect(await prisma.healthProfile.findUnique({ where: { userId: conta.id } })).toBeNull();
    expect(await prisma.onboardingProfile.findUnique({ where: { userId: conta.id } })).toBeNull();
    expect(await prisma.dailyCheckin.count({ where: { userId: conta.id } })).toBe(0);
    expect(await prisma.consent.count({ where: { userId: conta.id } })).toBe(0);
    expect(await prisma.refreshToken.count({ where: { userId: conta.id } })).toBe(0);
    // P-06: o que a pessoa escreveu some junto com ela.
    expect(await prisma.note.count({ where: { userId: conta.id } })).toBe(0);
  });

  it('AUTH-07: o registro de acesso fica, mas sem dono', async () => {
    const comDono = await prisma.accessLog.count({ where: { userId: conta.id } });
    expect(comDono).toBe(0);

    // As linhas continuam existindo — é o que a lei manda guardar.
    const semDono = await prisma.accessLog.count({ where: { userId: null } });
    expect(semDono).toBeGreaterThan(0);
  });

  it('AUTH-07: depois de excluída, a conta não entra mais', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, senha: conta.senha })
      .expect(401);

    await request(app.getHttpServer())
      .get('/auth/eu')
      .set('Authorization', `Bearer ${conta.accessToken}`)
      .expect(401);
  });

  it('AUTH-07: ninguém exclui conta sem estar logado', async () => {
    await request(app.getHttpServer()).delete('/auth/conta').expect(401);
  });
});
