import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { ORIENTACOES_DE_TESTE } from './../src/ayurveda/conteudo-de-teste.js';
import { semearAyurveda } from './../src/ayurveda/semear-ayurveda.js';
import { semearCatalogo } from './semear-catalogo.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * "Ayurveda hoje" (AYV-03).
 *
 * O que estes testes guardam é o que quebra sem avisar: o sorteio escorregar
 * dentro do mesmo dia, a aba ficar vazia para quem pulou o passo do cadastro,
 * e a orientação de um dosha vazar para quem é de outro.
 */
describe('Ayurveda hoje (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const comPerfil = `ayurveda-vata-${marca}@life.local`;
  const semPerfil = `ayurveda-sem-${marca}@life.local`;
  let tokenComPerfil = '';
  let tokenSemPerfil = '';
  let idComPerfil = '';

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

    const uma = await criarContaVerificada(app, { nome: 'Quem tem perfil', email: comPerfil });
    tokenComPerfil = uma.accessToken;
    idComPerfil = uma.id;
    await prisma.onboardingProfile.upsert({
      where: { userId: idComPerfil },
      create: { userId: idComPerfil, constituicao: 'vata' },
      update: { constituicao: 'vata' },
    });

    const outra = await criarContaVerificada(app, { nome: 'Quem pulou', email: semPerfil });
    tokenSemPerfil = outra.accessToken;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [comPerfil, semPerfil] } } });
    await app.close();
  });

  function pedir(caminho: string, token = tokenComPerfil) {
    return request(app.getHttpServer()).get(caminho).set('Authorization', `Bearer ${token}`);
  }

  it('exige login', async () => {
    await request(app.getHttpServer()).get('/ayurveda/hoje?dia=2026-12-23').expect(401);
  });

  it('recusa dia fora do formato', async () => {
    await pedir('/ayurveda/hoje?dia=23-12-2026').expect(400);
    await pedir('/ayurveda/hoje').expect(400);
  });

  describe('a escolha do dia', () => {
    it('entrega orientação e dica', async () => {
      const resposta = await pedir('/ayurveda/hoje?dia=2026-12-23').expect(200);

      expect(resposta.body.orientacao).toMatchObject({
        id: expect.any(String),
        titulo: expect.any(String),
        resumo: expect.any(String),
      });
      expect(resposta.body.dica.texto.length).toBeGreaterThan(20);
    });

    it('o cartão não traz a explicação inteira', async () => {
      // Ela é o conteúdo da outra tela; mandar tudo aqui só engordaria a
      // resposta da aba que abre primeiro.
      const resposta = await pedir('/ayurveda/hoje?dia=2026-12-23').expect(200);

      expect(resposta.body.orientacao).not.toHaveProperty('tradicao');
      expect(resposta.body.orientacao).not.toHaveProperty('fisiologia');
      expect(resposta.body.orientacao).not.toHaveProperty('acoes');
    });

    it('não muda dentro do mesmo dia', async () => {
      // É o ponto mais fácil de quebrar: um sorteio comum trocaria o conteúdo
      // enquanto a pessoa lê a tela, e isso não parece sorteio, parece defeito.
      const manha = await pedir('/ayurveda/hoje?dia=2026-12-23').expect(200);
      const noite = await pedir('/ayurveda/hoje?dia=2026-12-23').expect(200);

      expect(noite.body.orientacao.id).toBe(manha.body.orientacao.id);
      expect(noite.body.dica.id).toBe(manha.body.dica.id);
    });

    it('troca na virada do dia', async () => {
      const dias = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'];
      const vistas = new Set<string>();
      for (const dia of dias) {
        const resposta = await pedir(`/ayurveda/hoje?dia=${dia}`).expect(200);
        vistas.add(resposta.body.orientacao.id as string);
      }
      expect(vistas.size).toBeGreaterThan(1);
    });

    it('duas pessoas no mesmo dia não recebem sempre a mesma coisa', async () => {
      // A semente leva o usuário junto: senão a aba viraria um mural, igual
      // para todo mundo, e perderia o sentido de ser por perfil.
      const dias = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'];
      let diferentes = 0;
      for (const dia of dias) {
        const uma = await pedir(`/ayurveda/hoje?dia=${dia}`, tokenComPerfil).expect(200);
        const outra = await pedir(`/ayurveda/hoje?dia=${dia}`, tokenSemPerfil).expect(200);
        if (uma.body.orientacao.id !== outra.body.orientacao.id) diferentes++;
      }
      expect(diferentes).toBeGreaterThan(0);
    });
  });

  describe('a mesma leitura na Home e na aba (MOT-16)', () => {
    // A Home manda o cartão "Ayurveda hoje" para a orientação que a etapa 8 do
    // motor escolheu pelos sinais do check-in; a aba escolhia a sua, por
    // sorteio da constituição. No mesmo dia, as duas telas afirmavam leituras
    // diferentes — e é a mesma frase, "sua leitura de hoje", nas duas.
    const comCheckin = `ayurveda-home-${marca}@life.local`;
    const diaDoCheckin = '2026-09-28';
    let tokenCheckin = '';

    beforeAll(async () => {
      // O `/hoje` precisa de catálogo aprovado para responder 200.
      await semearCatalogo(prisma);

      const conta = await criarContaVerificada(app, {
        nome: 'Quem fez check-in',
        email: comCheckin,
        aceiteSaude: true,
        onboarding: {
          objetivoPrincipal: 'estresse',
          objetivosSecundarios: [],
          experiencia: { asanas: 'comecando' },
          estilos: ['Hatha'],
          passoConcluido: 5,
        },
        saude: { condicoes: [] },
      });
      tokenCheckin = conta.accessToken;

      await prisma.onboardingProfile.update({
        where: { userId: conta.id },
        data: { constituicao: 'kapha' },
      });

      // Corpo cansado (AYU-006) e digestão pesada (AYU-009): dois sinais kapha,
      // o bastante para a etapa 8 afirmar a leitura do dia.
      await request(app.getHttpServer())
        .put('/checkin')
        .set('Authorization', `Bearer ${tokenCheckin}`)
        .send({
          dia: diaDoCheckin,
          sono: 'ruim',
          energia: 'baixa',
          corpo: 'cansado',
          dor: 'nenhuma',
          estresse: 'tranquilo',
          digestao: 'pesada',
          humor: 'equilibrado',
          tempo: 20,
        })
        .expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: comCheckin } });
    });

    it('a aba mostra a orientação que a Home aponta', async () => {
      const home = await request(app.getHttpServer())
        .get(`/hoje?dia=${diaDoCheckin}`)
        .set('Authorization', `Bearer ${tokenCheckin}`)
        .expect(200);

      expect(home.body.ayurvedaHoje?.orientacaoId).toBeDefined();

      const aba = await pedir(`/ayurveda/hoje?dia=${diaDoCheckin}`, tokenCheckin).expect(200);

      expect(aba.body.orientacao.id).toBe(home.body.ayurvedaHoje.orientacaoId);
    });

    it('sem check-in no dia, a aba continua entregando a leitura da constituição', async () => {
      // A etapa 8 se cala sem sinais, e calar junto deixaria a aba vazia para
      // quem abriu antes do check-in. O sorteio estável segue sendo o chão.
      const aba = await pedir('/ayurveda/hoje?dia=2026-10-05', tokenCheckin).expect(200);

      expect(aba.body.orientacao).toMatchObject({ id: expect.any(String) });
      expect(['kapha', 'geral']).toContain(aba.body.orientacao.dosha);
    });
  });

  describe('o perfil ayurvédico', () => {
    it('quem tem dosha recebe o dele ou o geral, nunca o de outro', async () => {
      const dias = [
        '2026-12-20',
        '2026-12-21',
        '2026-12-22',
        '2026-12-23',
        '2026-12-24',
        '2026-12-25',
        '2026-12-26',
        '2026-12-27',
        '2026-12-28',
        '2026-12-29',
      ];

      for (const dia of dias) {
        const resposta = await pedir(`/ayurveda/hoje?dia=${dia}`, tokenComPerfil).expect(200);
        expect(resposta.body.dosha).toBe('vata');
        expect(['vata', 'geral'], `dia ${dia}`).toContain(resposta.body.orientacao.dosha);
      }
    });

    it('quem pulou o passo recebe conteúdo geral, e não uma tela vazia', async () => {
      // O passo 4 do cadastro é opcional. Uma aba que só funciona depois de
      // respondê-lo seria uma aba quebrada para quem escolheu pular.
      const resposta = await pedir('/ayurveda/hoje?dia=2026-12-23', tokenSemPerfil).expect(200);

      expect(resposta.body.dosha).toBeNull();
      expect(resposta.body.orientacao.dosha).toBe('geral');
      expect(resposta.body.dica).not.toBeNull();
    });
  });

  describe('entenda por quê', () => {
    const umaOrientacao = ORIENTACOES_DE_TESTE[0]!;

    it('entrega os dois blocos separados e as ações', async () => {
      // AYV-03: tradição e fisiologia nunca chegam no mesmo campo.
      const resposta = await pedir(`/ayurveda/orientacoes/${umaOrientacao.id}`).expect(200);

      expect(resposta.body.tradicao.length).toBeGreaterThan(80);
      expect(resposta.body).toHaveProperty('fisiologia');
      expect(resposta.body.tradicao).not.toBe(resposta.body.fisiologia);
      expect(resposta.body.acoes.length).toBeGreaterThanOrEqual(2);
    });

    it('a orientação que o dia escolheu sempre abre', async () => {
      const hoje = await pedir('/ayurveda/hoje?dia=2026-12-23').expect(200);
      await pedir(`/ayurveda/orientacoes/${hoje.body.orientacao.id}`).expect(200);
    });

    it('não devolve orientação que não existe', async () => {
      await pedir('/ayurveda/orientacoes/AYU-999').expect(404);
    });

    it('orientação desativada não abre', async () => {
      await prisma.ayurvedaGuidance.update({
        where: { id: umaOrientacao.id },
        data: { ativo: false },
      });
      try {
        await pedir(`/ayurveda/orientacoes/${umaOrientacao.id}`).expect(404);
      } finally {
        await prisma.ayurvedaGuidance.update({
          where: { id: umaOrientacao.id },
          data: { ativo: true },
        });
      }
    });

    it('ADM-07: orientação em rascunho não abre', async () => {
      // `ativo` e `status` são coisas diferentes: aposentar uma orientação
      // publicada não é o mesmo que ainda não ter passado pelo master.
      await prisma.ayurvedaGuidance.update({
        where: { id: umaOrientacao.id },
        data: { status: 'RASCUNHO' },
      });
      try {
        await pedir(`/ayurveda/orientacoes/${umaOrientacao.id}`).expect(404);
      } finally {
        await prisma.ayurvedaGuidance.update({
          where: { id: umaOrientacao.id },
          data: { status: 'APROVADO' },
        });
      }
    });
  });

  describe('aprovação (ADM-07)', () => {
    const idEmRascunho = `AYU-RASCUNHO-${marca}`;

    afterAll(async () => {
      await prisma.ayurvedaGuidance.deleteMany({ where: { id: idEmRascunho } });
    });

    it('orientação em rascunho não entra no sorteio do dia', async () => {
      await prisma.ayurvedaGuidance.create({
        data: {
          id: idEmRascunho,
          dosha: 'vata',
          titulo: 'Orientação ainda não aprovada',
          resumo: 'Texto que o master ainda não leu.',
          tradicao: 'Leitura tradicional em rascunho.',
          acoes: ['Primeira ação', 'Segunda ação'],
          status: 'RASCUNHO',
        },
      });

      // Trinta dias bastam para o rodízio passar por todas as orientações
      // ativas de vata: se a de rascunho pudesse sair, sairia em algum deles.
      const sorteadas = new Set<string>();
      for (let dia = 1; dia <= 30; dia += 1) {
        const data = `2026-12-${String(dia).padStart(2, '0')}`;
        const resposta = await pedir(`/ayurveda/hoje?dia=${data}`).expect(200);
        sorteadas.add(resposta.body.orientacao.id as string);
      }

      expect(sorteadas).not.toContain(idEmRascunho);
    });

    it('as orientações que já estavam publicadas continuam publicadas', async () => {
      const resposta = await pedir('/ayurveda/hoje?dia=2026-12-23').expect(200);
      expect(resposta.body.orientacao.id).toBeTruthy();
    });
  });

  /**
   * O check-in semanal de Ayurveda (AYV-02).
   *
   * É a fonte que faltava a pitta: até aqui, nenhuma pergunta do app acionava
   * AYU-004, AYU-005 ou AYU-008, e o dosha era inalcançável.
   */
  describe('check-in semanal (AYV-02)', () => {
    const email = `ayurveda-semanal-${marca}@life.local`;
    const semSaude = `ayurveda-semanal-sem-${marca}@life.local`;
    // Segunda e quarta da mesma semana ISO; o terceiro dia é da seguinte.
    const segunda = '2026-12-21';
    const quarta = '2026-12-23';
    const semanaSeguinte = '2026-12-28';
    let token = '';
    let tokenSemSaude = '';
    let userId = '';

    beforeAll(async () => {
      await semearCatalogo(prisma);

      const conta = await criarContaVerificada(app, {
        nome: 'Quem responde o semanal',
        email,
        aceiteSaude: true,
        onboarding: {
          objetivoPrincipal: 'estresse',
          objetivosSecundarios: [],
          experiencia: { asanas: 'comecando' },
          estilos: ['Hatha'],
          passoConcluido: 5,
        },
        saude: { condicoes: [] },
      });
      token = conta.accessToken;
      userId = conta.id;

      const outra = await criarContaVerificada(app, {
        nome: 'Quem não consentiu',
        email: semSaude,
      });
      tokenSemSaude = outra.accessToken;

      // Um check-in diário neutro: a etapa 8 só é consultada depois dele, e
      // nenhuma das respostas aciona sinal diário nenhum — o que aparecer na
      // leitura veio do semanal.
      await request(app.getHttpServer())
        .put('/checkin')
        .set('Authorization', `Bearer ${token}`)
        .send({
          dia: quarta,
          sono: 'razoavel',
          energia: 'media',
          corpo: 'normal',
          dor: 'nenhuma',
          estresse: 'tranquilo',
          digestao: 'normal',
          humor: 'equilibrado',
          tempo: 20,
        })
        .expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: { in: [email, semSaude] } } });
    });

    function responder(corpo: object, comToken = token) {
      return request(app.getHttpServer())
        .put('/ayurveda/checkin-semanal')
        .set('Authorization', `Bearer ${comToken}`)
        .send(corpo);
    }

    it('AYV-02: grava o check-in da semana', async () => {
      const resposta = await responder({
        dia: segunda,
        apetite: 'intensa',
        intestino: 'solto',
        sinais: ['calor'],
      }).expect(200);

      expect(resposta.body).toMatchObject({ semana: '2026-W52', apetite: 'intensa' });

      const linha = await prisma.ayurvedaWeeklyCheckin.findUnique({
        where: { userId_semana: { userId, semana: '2026-W52' } },
      });
      expect(linha?.sinais).toEqual(['calor']);
    });

    it('Review Focus 2: dois dias da mesma semana não criam duas linhas', async () => {
      await responder({ dia: segunda, apetite: 'normal', intestino: 'normal', sinais: [] }).expect(
        200,
      );
      await responder({
        dia: quarta,
        apetite: 'intensa',
        intestino: 'solto',
        sinais: ['calor', 'azia'],
      }).expect(200);

      const linhas = await prisma.ayurvedaWeeklyCheckin.findMany({ where: { userId } });
      expect(linhas).toHaveLength(1);
      // E a resposta mais nova é a que vale: corrigir é legítimo.
      expect(linhas[0]?.apetite).toBe('intensa');
    });

    it('AYV-02: a semana seguinte é um registro novo', async () => {
      await responder({
        dia: semanaSeguinte,
        apetite: 'normal',
        intestino: 'normal',
        sinais: [],
      }).expect(200);

      const linhas = await prisma.ayurvedaWeeklyCheckin.findMany({ where: { userId } });
      expect(linhas.map((linha) => linha.semana).sort()).toEqual(['2026-W52', '2026-W53']);
    });

    it('AYV-02: a tela sabe se já perguntou nesta semana', async () => {
      const respondida = await request(app.getHttpServer())
        .get(`/ayurveda/checkin-semanal?dia=${quarta}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(respondida.body.respondido).toBe(true);

      const outra = await request(app.getHttpServer())
        .get('/ayurveda/checkin-semanal?dia=2027-02-01')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(outra.body).toEqual({ respondido: false, checkin: null });
    });

    it('o check-in semanal muda a leitura do Ayurveda hoje', async () => {
      // Calor, azia e fome intensa: três sinais de pitta, todos do semanal.
      await responder({
        dia: quarta,
        apetite: 'intensa',
        intestino: 'normal',
        sinais: ['calor', 'azia'],
      }).expect(200);

      const aba = await pedir(`/ayurveda/hoje?dia=${quarta}`, token).expect(200);
      expect(aba.body.orientacao.dosha).toBe('pitta');

      // E a Home afirma a mesma coisa (MOT-16).
      const home = await request(app.getHttpServer())
        .get(`/hoje?dia=${quarta}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(home.body.ayurvedaHoje?.orientacaoId).toBe(aba.body.orientacao.id);
      expect(home.body.ayurvedaHoje?.confianca).toBe(3);
    });

    it('AYV-01: "Meu Ayurveda" separa a constituição declarada da tendência de hoje', async () => {
      await responder({
        dia: quarta,
        apetite: 'intensa',
        intestino: 'normal',
        sinais: ['calor', 'azia'],
      }).expect(200);

      const meu = await pedir(`/ayurveda/meu?dia=${quarta}`, token).expect(200);

      expect(meu.body.tendencia).toMatchObject({ dosha: 'pitta' });
      expect(meu.body.tendencia.sinais).toHaveLength(3);
      expect(meu.body.respondidoNaSemana).toBe(true);
      // AYU-001: contagem inteira, nunca porcentagem.
      expect(JSON.stringify(meu.body)).not.toMatch(/%/);
    });

    it('AYV-01: quem não respondeu nada não recebe tendência inventada', async () => {
      const meu = await pedir('/ayurveda/meu?dia=2027-03-01', tokenSemPerfil).expect(200);

      expect(meu.body).toEqual({ prakriti: null, tendencia: null, respondidoNaSemana: false });
    });

    it('PRIV-01: sem consentimento de saúde, nem grava nem lê', async () => {
      await responder(
        { dia: quarta, apetite: 'intensa', intestino: 'solto', sinais: [] },
        tokenSemSaude,
      ).expect(403);

      await request(app.getHttpServer())
        .get(`/ayurveda/checkin-semanal?dia=${quarta}`)
        .set('Authorization', `Bearer ${tokenSemSaude}`)
        .expect(403);
    });

    it('PRIV-01: revogado o consentimento, o semanal sai da recomendação', async () => {
      const antes = await pedir(`/ayurveda/hoje?dia=${quarta}`, token).expect(200);
      expect(antes.body.orientacao.dosha).toBe('pitta');

      await prisma.consent.create({
        data: { userId, tipo: 'SAUDE', aceito: false, versao: '2026-09-10' },
      });

      const depois = await pedir(`/ayurveda/hoje?dia=${quarta}`, token).expect(200);
      expect(depois.body.orientacao.dosha).not.toBe('pitta');

      await prisma.consent.create({
        data: { userId, tipo: 'SAUDE', aceito: true, versao: '2026-09-10' },
      });
    });

    it('recusa resposta fora da lista', async () => {
      await responder({
        dia: quarta,
        apetite: 'devorando',
        intestino: 'normal',
        sinais: [],
      }).expect(400);

      await responder({
        dia: quarta,
        apetite: 'normal',
        intestino: 'normal',
        sinais: ['inchaco'],
      }).expect(400);

      await responder({
        dia: '23/12/2026',
        apetite: 'normal',
        intestino: 'normal',
        sinais: [],
      }).expect(400);
    });

    it('exige login', async () => {
      await request(app.getHttpServer())
        .put('/ayurveda/checkin-semanal')
        .send({ dia: quarta, apetite: 'normal', intestino: 'normal', sinais: [] })
        .expect(401);
    });
  });
});
