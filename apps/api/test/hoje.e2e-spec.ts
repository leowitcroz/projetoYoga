import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { semearCatalogo } from './semear-catalogo.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * Caminho completo: cadastro → check-in → recomendação.
 * É o teste que prova que o motor está mesmo ligado na API.
 */
describe('Prática de hoje (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const email = `hoje-${marca}@life.local`;
  const senha = 'segredo123';
  const hoje = '2026-09-28';
  let token = '';
  // O mesmo dia pode ter check-in de outras contas no banco de desenvolvimento:
  // toda consulta deste teste precisa filtrar por usuário.
  let userId = '';

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    // A mesma configuração do `main.ts`: sem `transform`, o `@Type(() => Number)`
    // dos DTOs não roda, e o teste deixa de exercitar o que a produção faz.
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    // O catálogo precisa existir no banco para o motor ter o que escolher.
    await semearCatalogo(prisma);

    const conta = await criarContaVerificada(app, {
      nome: 'Ana de Teste',
      email,
      senha,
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

    token = conta.accessToken;
    userId = conta.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('HOME-01: sem check-in, a Home não recomenda', async () => {
    await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  it('guarda o check-in do dia (CHK-01)', async () => {
    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${token}`)
      .send({
        dia: hoje,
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

    const salvo = await prisma.dailyCheckin.findFirst({ where: { userId, dia: hoje } });
    expect(salvo?.sono).toBe('ruim');
  });

  it('MOT-08: devolve principal e alternativa dentro do tempo', async () => {
    const resposta = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(resposta.body.principal).toBeDefined();
    expect(resposta.body.principal.conteudo.duracaoMin).toBeLessThanOrEqual(20);
    expect(resposta.body.principal.explicacao.length).toBeGreaterThan(10);
    expect(resposta.body.alternativa?.conteudo.modalidade).not.toBe(
      resposta.body.principal.conteudo.modalidade,
    );
    expect(['recuperacao', 'tensao', 'desaceleracao', 'disponibilidade']).toContain(
      resposta.body.estadoFuncional,
    );
  });

  it('MOT-10: a recomendação fica registrada com auditoria', async () => {
    const registro = await prisma.recommendation.findFirst({
      where: { userId, dia: hoje },
      orderBy: { criadoEm: 'desc' },
    });

    // A versão é a que estava vigente na hora, e não a literal "v1": o admin
    // pode ter salvo pesos novos (ADM-08), e o que importa é a recomendação
    // registrar qual configuração usou.
    expect(registro?.versaoConfig).toMatch(/^v\d+$/);
    const versao = await prisma.engineConfigVersion.findUnique({
      where: { versao: registro?.versaoConfig ?? '' },
    });
    expect(versao, 'a versão registrada tem de existir na tabela').not.toBeNull();

    expect(registro?.principalId).toBeTruthy();
    const auditoria = registro?.auditoria as { ranking?: unknown[]; exclusoes?: unknown[] };
    expect(Array.isArray(auditoria.ranking)).toBe(true);
    expect(Array.isArray(auditoria.exclusoes)).toBe(true);
  });

  it('CHK-04: refazer o check-in muda a recomendação', async () => {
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
        tempo: 45,
      })
      .expect(200);

    const resposta = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // Com 45 minutos disponíveis, práticas mais longas passam a caber.
    expect(resposta.body.principal.conteudo.duracaoMin).toBeLessThanOrEqual(45);
    expect(resposta.body.estadoFuncional).not.toBe('recuperacao');
  });

  it('SEG-R05: dor no pescoço tira a carga cervical da recomendação', async () => {
    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${token}`)
      .send({
        dia: hoje,
        sono: 'bom',
        energia: 'alta',
        corpo: 'disposto',
        dor: 'forte',
        regiaoDaDor: 'cervical',
        estresse: 'tranquilo',
        digestao: 'normal',
        humor: 'equilibrado',
        tempo: 60,
      })
      .expect(200);

    const resposta = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(resposta.body.aviso).toMatch(/dor/i);

    const registro = await prisma.recommendation.findFirst({
      where: { userId, dia: hoje },
      orderBy: { criadoEm: 'desc' },
    });
    const auditoria = registro?.auditoria as { ranking: { conteudo: { id: string } }[] };
    const ids = auditoria.ranking.map((item) => item.conteudo.id);

    expect(ids).not.toContain('PRAT-025'); // invertidas guiadas, carga cervical 3
  });

  it('refazer o check-in não penaliza a aula recomendada minutos antes', async () => {
    const checkin = {
      dia: hoje,
      sono: 'razoavel',
      energia: 'media',
      corpo: 'normal',
      dor: 'nenhuma',
      estresse: 'tranquilo',
      digestao: 'normal',
      humor: 'equilibrado',
      tempo: 20,
    };

    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${token}`)
      .send(checkin)
      .expect(200);

    const primeira = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // Mesmas respostas, pedidas de novo: o resultado tem de ser o mesmo.
    const segunda = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(segunda.body.principal.conteudo.id).toBe(primeira.body.principal.conteudo.id);
    expect(segunda.body.principal.scoreFinal).toBe(primeira.body.principal.scoreFinal);
  });

  it('MOT-03: a prática nunca passa do tempo disponível, e avisa se for mais curta', async () => {
    await request(app.getHttpServer())
      .put('/checkin')
      .set('Authorization', `Bearer ${token}`)
      .send({
        dia: hoje,
        sono: 'razoavel',
        energia: 'media',
        corpo: 'normal',
        dor: 'nenhuma',
        estresse: 'tranquilo',
        digestao: 'normal',
        humor: 'equilibrado',
        tempo: 30,
      })
      .expect(200);

    const resposta = await request(app.getHttpServer())
      .get(`/hoje?dia=${hoje}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const escolhida = resposta.body.principal.conteudo;

    // Teto: nunca mais longa que o tempo que a pessoa tem.
    expect(escolhida.duracaoMin).toBeLessThanOrEqual(30);

    // Se veio mais curta do que o pedido, a pessoa precisa saber por quê —
    // a adequação vence o relógio, mas não em silêncio.
    if (escolhida.duracaoMin < 25) {
      expect(resposta.body.aviso).toContain('30 minutos');
    }
  });

  /**
   * HOME-04 — os cards secundários (MOT-15 a MOT-17).
   *
   * Até a Fase 4 o `/hoje` chamava `recomendarDia` sem `acervo`: as etapas 7,
   * 8 e 9 e a camada de jornada existiam, testadas, e nunca rodavam.
   */
  describe('HOME-04: os cards secundários', () => {
    // Esta suíte semeia o próprio acervo. Antes ela se apoiava no seed de
    // desenvolvimento ("o seed da Cozinha põe 18 aprovadas no banco") e no
    // acervo de outras suítes e2e, que rodam **em paralelo contra o mesmo
    // banco**: em banco limpo de CI, a asserção passava ou falhava conforme a
    // ordem dos workers.
    const marcaAcervo = `acervo-${marca}`;
    let categoriaId = '';

    beforeAll(async () => {
      const categoria = await prisma.recipeCategory.create({
        data: { nome: `Teste ${marcaAcervo}`, slug: marcaAcervo },
      });
      categoriaId = categoria.id;

      await prisma.recipe.create({
        data: {
          id: `REC-${marcaAcervo}`,
          titulo: 'Canja morna de teste',
          tempoMin: 30,
          categoriaId,
          status: 'APROVADO',
        },
      });

      await prisma.course.create({
        data: {
          id: `CUR-${marcaAcervo}`,
          titulo: 'Curso de teste',
          // A etapa 7 compara o tema do curso com o objetivo do cadastro, e o
          // desta conta é `estresse`. Os temas do painel (fisiologia, yoga,
          // classicos) e os objetivos do ONB-01 só coincidem em `ayurveda` e
          // `filosofia` — anotado no ledger da fase.
          tema: 'estresse',
          status: 'APROVADO',
          // Duas aulas: a etapa 7 precisa ter para onde ir quando a primeira
          // for marcada como concluída.
          aulas: {
            create: [
              { id: `AULA-A-${marcaAcervo}`, titulo: 'Aula A de teste', ordem: 1 },
              { id: `AULA-B-${marcaAcervo}`, titulo: 'Aula B de teste', ordem: 2 },
            ],
          },
        },
      });

      await prisma.ayurvedaGuidance.create({
        data: {
          id: `ORI-${marcaAcervo}`,
          dosha: 'kapha',
          titulo: 'Leveza no dia de teste',
          resumo: 'Resumo de teste',
          tradicao: 'Leitura tradicional de teste',
          ativo: true,
          status: 'APROVADO',
        },
      });
    });

    afterAll(async () => {
      await prisma.lessonEvent.deleteMany({ where: { userId } });
      await prisma.ayurvedaGuidance.deleteMany({ where: { id: `ORI-${marcaAcervo}` } });
      await prisma.course.deleteMany({ where: { id: `CUR-${marcaAcervo}` } });
      await prisma.recipe.deleteMany({ where: { id: `REC-${marcaAcervo}` } });
      await prisma.recipeCategory.deleteMany({ where: { id: categoriaId } });
    });

    it('a resposta traz os cards que o acervo sustenta', async () => {
      const resposta = await request(app.getHttpServer())
        .get(`/hoje?dia=${hoje}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // A jornada só depende do histórico, então vem sempre.
      expect(resposta.body.jornada).toBeDefined();

      expect(resposta.body.cozinhaHoje?.receitaIds?.length).toBeGreaterThan(0);
      expect(resposta.body.cozinhaHoje?.excluidasPorAlergia).toBe(0);
      expect(resposta.body.aprendaHoje?.aulaId).toBeDefined();
    });

    it('AYU-001: a confiança do Ayurveda é contagem de sinais, nunca porcentagem', async () => {
      // O check-in da suíte aciona um sinal vata e um kapha, e a config exige
      // dois concordantes: `ayurvedaHoje` vinha sempre `undefined` e o teste
      // antigo, todo dentro de um `if (ayurveda)`, nunca asseria nada. Aqui a
      // digestão pesada acrescenta o segundo sinal kapha (AYU-009).
      await request(app.getHttpServer())
        .put('/checkin')
        .set('Authorization', `Bearer ${token}`)
        .send({
          dia: hoje,
          sono: 'ruim',
          energia: 'baixa',
          corpo: 'cansado',
          dor: 'nenhuma',
          estresse: 'alto',
          digestao: 'pesada',
          humor: 'oscilando',
          tempo: 20,
        })
        .expect(200);

      try {
        const resposta = await request(app.getHttpServer())
          .get(`/hoje?dia=${hoje}`)
          .set('Authorization', `Bearer ${token}`)
          .expect(200);

        const ayurveda = resposta.body.ayurvedaHoje;
        expect(ayurveda).toBeDefined();
        expect(Number.isInteger(ayurveda.confianca)).toBe(true);
        expect(ayurveda.confianca).toBeGreaterThanOrEqual(2);
        expect(ayurveda.confianca).toBeLessThanOrEqual(8);
        // Nada de porcentagem nem de fração: a Matriz manda evitar precisão
        // matemática falsa, e o campo é contagem de sinais.
        expect(JSON.stringify(ayurveda)).not.toMatch(/%|0\.\d/);
      } finally {
        // Devolve o check-in que as outras asserções da suíte esperam.
        await request(app.getHttpServer())
          .put('/checkin')
          .set('Authorization', `Bearer ${token}`)
          .send({
            dia: hoje,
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
      }
    });

    it('a aula já concluída não volta como Aprenda hoje', async () => {
      // A etapa 7 não lê histórico de aula: quem filtra é quem monta o
      // acervo. Sem isso o card trava na mesma aula para sempre.
      const primeira = await request(app.getHttpServer())
        .get(`/hoje?dia=${hoje}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Sem `if (!aulaId) return`: o `beforeAll` desta suíte garante duas
      // aulas aprovadas, então não haver aula nenhuma é falha de verdade.
      const aulaId = primeira.body.aprendaHoje?.aulaId as string;
      expect(aulaId).toBeDefined();

      await prisma.lessonEvent.create({ data: { userId, lessonId: aulaId } });

      const depois = await request(app.getHttpServer())
        .get(`/hoje?dia=${hoje}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(depois.body.aprendaHoje?.aulaId).not.toBe(aulaId);

      await prisma.lessonEvent.deleteMany({ where: { userId, lessonId: aulaId } });
    });
  });

  /**
   * Eventos de uso e feedback pós-prática (PRA-05, PRA-06).
   *
   * O feedback se prende ao evento de conclusão: sem ter concluído, não há o
   * que avaliar. E a mesma prática avaliada duas vezes no mesmo dia atualiza
   * o evento que já existe — senão o histórico do motor passa a contar duas
   * práticas onde houve uma.
   */
  describe('PRA-05 e PRA-06: eventos e feedback', () => {
    let praticaId = '';

    beforeAll(async () => {
      const pratica = await prisma.content.findFirst({ where: { status: 'APROVADO' } });
      praticaId = pratica?.id ?? '';
    });

    afterEach(async () => {
      await prisma.practiceEvent.deleteMany({ where: { userId } });
    });

    it('PRA-05: recusa o feedback sem conclusão registrada', async () => {
      const resposta = await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/feedback`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, gostou: true })
        .expect(400);

      expect(resposta.body.message).toContain('concluída');
    });

    it('PRA-05: as três respostas são opcionais', async () => {
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'CONCLUIDA' })
        .expect(201);

      // Pular sem responder nada é uma resposta válida: o PRA-05 diz
      // "opcional", e exigir `gostou` transformava pular em erro 400.
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/feedback`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje })
        .expect(201);
    });

    it('PRA-05: guarda intensidade, gostei e comparação', async () => {
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'CONCLUIDA' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/feedback`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, gostou: true, intensidadePercebida: 'na-medida', comparacao: 'melhor' })
        .expect(201);

      const evento = await prisma.practiceEvent.findFirst({
        where: { userId, conteudoId: praticaId, dia: hoje, tipo: 'CONCLUIDA' },
      });

      expect(evento?.gostou).toBe(true);
      expect(evento?.intensidadePercebida).toBe('na-medida');
      expect(evento?.comparacao).toBe('melhor');
    });

    it('PRA-06: dois feedbacks no mesmo dia atualizam o mesmo evento', async () => {
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'CONCLUIDA' })
        .expect(201);

      for (const gostou of [true, false]) {
        await request(app.getHttpServer())
          .post(`/praticas/${praticaId}/feedback`)
          .set('Authorization', `Bearer ${token}`)
          .send({ dia: hoje, gostou })
          .expect(201);
      }

      const eventos = await prisma.practiceEvent.findMany({
        where: { userId, conteudoId: praticaId, dia: hoje, tipo: 'CONCLUIDA' },
      });

      expect(eventos).toHaveLength(1);
      expect(eventos[0]?.gostou).toBe(false);
    });

    it('PRA-06: concluir duas vezes no mesmo dia não cria duas práticas no histórico', async () => {
      // A tela de feedback grava a conclusão antes de enviar o feedback, e o
      // botão volta a funcionar quando o envio falha. Duas tentativas não
      // podem virar duas práticas: `sessoesFeitasNaSemana` (JOR-002) conta
      // linhas, e duas linhas empurram prática antiga de verdade para fora.
      for (let vez = 0; vez < 2; vez += 1) {
        await request(app.getHttpServer())
          .post(`/praticas/${praticaId}/eventos`)
          .set('Authorization', `Bearer ${token}`)
          .send({ dia: hoje, tipo: 'CONCLUIDA' })
          .expect(201);
      }

      const eventos = await prisma.practiceEvent.findMany({
        where: { userId, conteudoId: praticaId, dia: hoje, tipo: 'CONCLUIDA' },
      });

      expect(eventos).toHaveLength(1);
    });

    it('PRA-06: concluir de novo não apaga o feedback já dado', async () => {
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'CONCLUIDA' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/feedback`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, gostou: true, comparacao: 'melhor' })
        .expect(201);

      // Reenviar a conclusão é o que a tela faz quando o feedback falha na
      // rede. Não pode zerar o que a pessoa já respondeu.
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'CONCLUIDA' })
        .expect(201);

      const evento = await prisma.practiceEvent.findFirst({
        where: { userId, conteudoId: praticaId, dia: hoje, tipo: 'CONCLUIDA' },
      });

      expect(evento?.gostou).toBe(true);
      expect(evento?.comparacao).toBe('melhor');
    });

    it('PRA-06: repetir a prática no mesmo dia é evento próprio, e não conclusão a mais', async () => {
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'CONCLUIDA' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'REPETIDA' })
        .expect(201);

      const todos = await prisma.practiceEvent.findMany({
        where: { userId, conteudoId: praticaId, dia: hoje },
      });

      expect(todos.map((item) => item.tipo).sort()).toEqual(['CONCLUIDA', 'REPETIDA']);
    });

    it('PRA-06: registra os cinco tipos de evento, e o tempo de quem interrompeu', async () => {
      for (const tipo of ['INICIADA', 'CONCLUIDA', 'TROCADA', 'REPETIDA']) {
        await request(app.getHttpServer())
          .post(`/praticas/${praticaId}/eventos`)
          .set('Authorization', `Bearer ${token}`)
          .send({ dia: hoje, tipo })
          .expect(201);
      }

      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'INTERROMPIDA', segundosAssistidos: 420 })
        .expect(201);

      const interrompida = await prisma.practiceEvent.findFirst({
        where: { userId, conteudoId: praticaId, dia: hoje, tipo: 'INTERROMPIDA' },
      });

      expect(interrompida?.segundosAssistidos).toBe(420);
    });

    it('PRA-06: recusa um tipo de evento que não existe', async () => {
      await request(app.getHttpServer())
        .post(`/praticas/${praticaId}/eventos`)
        .set('Authorization', `Bearer ${token}`)
        .send({ dia: hoje, tipo: 'DESISTIU' })
        .expect(400);
    });
  });

  describe('F6.3: o histórico que chega ao motor', () => {
    let longa = '';

    beforeAll(async () => {
      const pratica = await prisma.content.findFirst({
        where: { status: 'APROVADO', duracaoMin: { gte: 45 } },
      });
      longa = pratica?.id ?? '';
    });

    beforeEach(async () => {
      // Uma hora disponível: com os 20 min do check-in anterior, toda prática
      // longa sai no filtro de tempo (MOT-03) antes de qualquer modificador,
      // e o APR-002 nunca teria candidato em que pesar.
      await request(app.getHttpServer())
        .put('/checkin')
        .set('Authorization', `Bearer ${token}`)
        .send({
          dia: hoje,
          sono: 'bom',
          energia: 'media',
          corpo: 'normal',
          dor: 'nenhuma',
          estresse: 'tranquilo',
          digestao: 'normal',
          humor: 'equilibrado',
          tempo: 60,
        })
        .expect(200);
    });

    afterEach(async () => {
      await prisma.practiceEvent.deleteMany({ where: { userId } });
    });

    it('APR-002: as interrupções entram no histórico e chegam ao aprendizado', async () => {
      // Cinco abandonos de prática longa é o que a aba 06 pede. Se a API
      // continuasse buscando só `CONCLUIDA`, a regra ficaria escrita e morta:
      // o motor nunca veria uma interrupção.
      for (let i = 1; i <= 5; i += 1) {
        await prisma.practiceEvent.create({
          data: {
            userId,
            conteudoId: longa,
            dia: `2026-09-2${i}`,
            tipo: 'INTERROMPIDA',
            segundosAssistidos: 180,
          },
        });
      }

      const resposta = await request(app.getHttpServer())
        .get(`/hoje?dia=${hoje}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const auditoria = JSON.stringify(resposta.body.auditoria ?? {});
      expect(auditoria).toContain('APR-002');
    });

    it('F6.3: sem ocorrências suficientes, nenhuma regra de aprendizado aparece', async () => {
      await prisma.practiceEvent.create({
        data: { userId, conteudoId: longa, dia: '2026-09-21', tipo: 'INTERROMPIDA' },
      });

      const resposta = await request(app.getHttpServer())
        .get(`/hoje?dia=${hoje}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(JSON.stringify(resposta.body.auditoria ?? {})).not.toContain('APR-0');
    });
  });

  it('não devolve recomendação para quem não está logado', async () => {
    await request(app.getHttpServer()).get(`/hoje?dia=${hoje}`).expect(401);
    await request(app.getHttpServer()).put('/checkin').send({ dia: hoje }).expect(401);
  });
});
