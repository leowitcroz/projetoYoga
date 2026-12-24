import { Test, type TestingModule } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { RECEITAS_DE_TESTE } from './../src/cozinha/receitas-de-teste.js';
import { semearCozinha } from './../src/cozinha/semear-cozinha.js';
import { criarContaVerificada } from './conta-de-teste.js';

/**
 * A Cozinha (COZ-01, COZ-02).
 *
 * Além dos filtros, dois testes cobrem o que o plano exige e o pedido não
 * mencionava: os dois saberes em campos separados (COZ-02) e a exclusão por
 * alérgeno (COZ-01), que hoje não tem o que excluir mas precisa funcionar no
 * dia em que o perfil guardar alergias.
 */
describe('Cozinha (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const marca = Date.now();
  const email = `cozinha-${marca}@life.local`;
  const emailDoMaster = `cozinha-master-${marca}@life.local`;
  let token = '';
  let tokenDoMaster = '';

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

    await semearCozinha(prisma);

    const conta = await criarContaVerificada(app, { nome: 'Quem cozinha', email });
    token = conta.accessToken;

    // Quem mexe na taxonomia (COZ-04). O papel é lido do banco a cada pedido,
    // mas o token precisa ser novo para a sessão já valer como master.
    await criarContaVerificada(app, { nome: 'Quem manda na cozinha', email: emailDoMaster });
    await prisma.user.update({ where: { email: emailDoMaster }, data: { papel: 'MASTER' } });
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: emailDoMaster, senha: 'segredo123' })
      .expect(200);
    tokenDoMaster = login.body.accessToken as string;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [email, emailDoMaster] } } });
    await app.close();
  });

  function pedir(caminho: string) {
    return request(app.getHttpServer()).get(caminho).set('Authorization', `Bearer ${token}`);
  }

  it('exige login', async () => {
    await request(app.getHttpServer()).get('/cozinha/receitas').expect(401);
  });

  describe('lista e filtros', () => {
    it('lista as receitas', async () => {
      const resposta = await pedir('/cozinha/receitas').expect(200);
      expect(resposta.body.receitas.length).toBeGreaterThanOrEqual(15);
    });

    it('a lista não entrega o preparo nem os dois blocos', async () => {
      const resposta = await pedir('/cozinha/receitas').expect(200);
      for (const receita of resposta.body.receitas) {
        expect(receita).not.toHaveProperty('preparo');
        expect(receita).not.toHaveProperty('nutricao');
        expect(receita).not.toHaveProperty('ayurveda');
      }
    });

    it('filtra por categoria', async () => {
      const resposta = await pedir('/cozinha/receitas?categoria=chas').expect(200);
      expect(resposta.body.receitas.length).toBeGreaterThan(0);
      for (const receita of resposta.body.receitas) expect(receita.categoria).toBe('chas');
    });

    it('filtra por objetivo', async () => {
      const resposta = await pedir('/cozinha/receitas?objetivo=digestao').expect(200);
      expect(resposta.body.receitas.length).toBeGreaterThan(0);
      for (const receita of resposta.body.receitas) expect(receita.objetivos).toContain('digestao');
    });

    it('as seis categorias e os seis objetivos têm receita', async () => {
      // O que a tela oferece tem de levar a algum lugar: filtro que abre uma
      // lista vazia é pior do que filtro nenhum.
      for (const categoria of [
        'cafe-da-manha',
        'refeicoes',
        'lanches',
        'bebidas',
        'chas',
        'doces',
      ]) {
        const resposta = await pedir(`/cozinha/receitas?categoria=${categoria}`).expect(200);
        expect(resposta.body.receitas.length, `categoria vazia: ${categoria}`).toBeGreaterThan(0);
      }
      for (const objetivo of ['digestao', 'energia', 'sono', 'proteina', 'leveza', 'imunidade']) {
        const resposta = await pedir(`/cozinha/receitas?objetivo=${objetivo}`).expect(200);
        expect(resposta.body.receitas.length, `objetivo vazio: ${objetivo}`).toBeGreaterThan(0);
      }
    });

    it('busca por nome', async () => {
      const resposta = await pedir('/cozinha/receitas?busca=kitchari').expect(200);
      expect(resposta.body.receitas.length).toBeGreaterThan(0);
      expect(String(resposta.body.receitas[0].titulo).toLowerCase()).toContain('kitchari');
    });

    it('destaque traz só o que está em "Para você hoje"', async () => {
      const resposta = await pedir('/cozinha/receitas?destaque=1').expect(200);
      expect(resposta.body.receitas.length).toBeGreaterThan(0);

      for (const receita of resposta.body.receitas) {
        const gravada = await prisma.recipe.findUnique({
          where: { id: receita.id as string },
          select: { destaqueHoje: true },
        });
        expect(gravada?.destaqueHoje).toBe(true);
      }
    });

    it('recusa categoria e objetivo inventados', async () => {
      await pedir('/cozinha/receitas?categoria=sobremesas').expect(400);
      await pedir('/cozinha/receitas?objetivo=felicidade').expect(400);
    });
  });

  describe('receita (COZ-02)', () => {
    it('entrega os dois saberes em campos separados', async () => {
      const resposta = await pedir('/cozinha/receitas/REC-003').expect(200);

      expect(resposta.body.nutricao).toBeTruthy();
      expect(resposta.body.ayurveda).toBeTruthy();
      expect(resposta.body.nutricao).not.toBe(resposta.body.ayurveda);
    });

    it('toda receita tem ingredientes e preparo', async () => {
      for (const receita of RECEITAS_DE_TESTE) {
        const resposta = await pedir(`/cozinha/receitas/${receita.id}`).expect(200);
        expect(resposta.body.ingredientes.length, receita.id).toBeGreaterThan(1);
        expect(resposta.body.preparo.length, receita.id).toBeGreaterThan(1);
      }
    });

    it('nenhum texto promete resultado (seção 9 do plano)', async () => {
      // A regra é não afirmar causa. Estes verbos são os que mais escapam ao
      // escrever receita: "melhora a digestão", "fortalece a imunidade".
      const proibidos =
        /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\b/i;

      for (const receita of RECEITAS_DE_TESTE) {
        expect(receita.nutricao, `promete em ${receita.id}`).not.toMatch(proibidos);
        expect(receita.ayurveda, `promete em ${receita.id}`).not.toMatch(proibidos);
      }
    });

    it('o bloco ayurvédico se identifica como leitura tradicional', async () => {
      const marcas = /tradi|ayurv|leitura|descreve|associa|considera|classifica|indica|aponta/i;
      for (const receita of RECEITAS_DE_TESTE) {
        expect(receita.ayurveda, `sem marca de tradição em ${receita.id}`).toMatch(marcas);
      }
    });

    it('não devolve receita que não existe', async () => {
      await pedir('/cozinha/receitas/REC-999').expect(404);
    });
  });

  describe('aprovação (ADM-07)', () => {
    const idEmRascunho = `REC-RASCUNHO-${marca}`;

    beforeAll(async () => {
      const categoria = await prisma.recipeCategory.findFirstOrThrow({ where: { ativo: true } });
      await prisma.recipe.create({
        data: {
          id: idEmRascunho,
          titulo: 'Receita que ainda não foi aprovada',
          tempoMin: 10,
          categoriaId: categoria.id,
          ingredientes: ['água', 'folha'],
          preparo: ['ferver', 'coar'],
          status: 'RASCUNHO',
        },
      });
    });

    afterAll(async () => {
      await prisma.recipe.deleteMany({ where: { id: idEmRascunho } });
    });

    it('receita em rascunho não aparece na aba Cozinha', async () => {
      const resposta = await pedir('/cozinha/receitas').expect(200);
      const ids = resposta.body.receitas.map((receita: { id: string }) => receita.id);
      expect(ids).not.toContain(idEmRascunho);
    });

    it('receita em rascunho não abre pela ficha', async () => {
      await pedir(`/cozinha/receitas/${idEmRascunho}`).expect(404);
    });

    it('as receitas que já estavam publicadas continuam publicadas', async () => {
      // A migração marcou como aprovado o que existia antes do fluxo. Se o
      // default RASCUNHO tivesse valido para elas, a aba esvaziava.
      const resposta = await pedir('/cozinha/receitas').expect(200);
      expect(resposta.body.receitas.length).toBeGreaterThanOrEqual(15);
    });
  });

  describe('alérgenos (COZ-01)', () => {
    let comAlergia = '';
    let emailAlergico = '';

    beforeAll(async () => {
      emailAlergico = `alergico-${marca}@life.local`;
      const conta = await criarContaVerificada(app, {
        nome: 'Quem tem alergia',
        email: emailAlergico,
      });
      comAlergia = conta.accessToken;

      await request(app.getHttpServer())
        .put('/onboarding/alergias')
        .set('Authorization', `Bearer ${comAlergia}`)
        .send({ alergias: ['gluten', 'lactose'] })
        .expect(200);
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: emailAlergico } });
    });

    function dele(caminho: string) {
      return request(app.getHttpServer()).get(caminho).set('Authorization', `Bearer ${comAlergia}`);
    }

    it('esconde da lista o que a pessoa não pode comer', async () => {
      const resposta = await dele('/cozinha/receitas').expect(200);

      expect(resposta.body.escondidas).toBeGreaterThan(0);
      for (const receita of resposta.body.receitas) {
        expect(receita.alergenos, receita.id).not.toContain('gluten');
        expect(receita.alergenos, receita.id).not.toContain('lactose');
      }
    });

    it('esconde também na busca e nos filtros, não só na lista solta', async () => {
      // Uma regra de segurança que vale só na tela inicial não vale nada: a
      // mesma receita apareceria por outro caminho.
      for (const caminho of [
        '/cozinha/receitas?busca=aveia',
        '/cozinha/receitas?categoria=cafe-da-manha',
        '/cozinha/receitas?objetivo=energia',
        '/cozinha/receitas?destaque=1',
      ]) {
        const resposta = await dele(caminho).expect(200);
        for (const receita of resposta.body.receitas) {
          expect(receita.alergenos, `${caminho} -> ${receita.id}`).not.toContain('gluten');
        }
      }
    });

    it('quando a pessoa pede, elas voltam — sempre marcadas', async () => {
      const resposta = await dele('/cozinha/receitas?comAlergenos=1').expect(200);

      const comConflito = resposta.body.receitas.filter(
        (r: { alergenosEmConflito: string[] }) => r.alergenosEmConflito.length > 0,
      );
      expect(comConflito.length).toBeGreaterThan(0);

      // Nenhuma volta calada: tudo que conflita vem com o conflito dito.
      for (const receita of resposta.body.receitas) {
        const conflito = receita.alergenos.filter((a: string) => ['gluten', 'lactose'].includes(a));
        expect(receita.alergenosEmConflito.sort()).toEqual(conflito.sort());
      }
    });

    it('o detalhe não esconde, mas avisa', async () => {
      const resposta = await dele('/cozinha/receitas/REC-001').expect(200);

      expect(resposta.body.alergenosEmConflito).toContain('gluten');
      expect(resposta.body.ingredientes.length).toBeGreaterThan(0);
    });

    it('quem não declarou alergia vê tudo', async () => {
      const resposta = await pedir('/cozinha/receitas').expect(200);

      expect(resposta.body.escondidas).toBe(0);
      expect(resposta.body.temAlergias).toBe(false);
      expect(resposta.body.receitas.length).toBeGreaterThanOrEqual(15);
    });

    it('"não tenho alergia" é diferente de "não respondi"', async () => {
      const email = `sem-alergia-${marca}@life.local`;
      const conta = await criarContaVerificada(app, { nome: 'Sem alergia', email });

      await request(app.getHttpServer())
        .put('/onboarding/alergias')
        .set('Authorization', `Bearer ${conta.accessToken}`)
        .send({ alergias: [] })
        .expect(200);

      const perfil = await prisma.onboardingProfile.findUnique({
        where: { userId: conta.id },
        select: { alergias: true, alergiasRespondido: true },
      });
      expect(perfil?.alergias).toEqual([]);
      expect(perfil?.alergiasRespondido).toBe(true);

      await prisma.user.delete({ where: { id: conta.id } });
    });

    it('recusa alergia fora da lista', async () => {
      await request(app.getHttpServer())
        .put('/onboarding/alergias')
        .set('Authorization', `Bearer ${comAlergia}`)
        .send({ alergias: ['poeira'] })
        .expect(400);
    });
  });

  describe('Minhas Receitas (COZ-03)', () => {
    it('salva, aparece na lista e sai com o mesmo toque', async () => {
      const salvar = () =>
        request(app.getHttpServer())
          .post('/cozinha/receitas/REC-007/salvar')
          .set('Authorization', `Bearer ${token}`);

      expect((await salvar().expect(200)).body.salva).toBe(true);

      const salvas = await pedir('/cozinha/receitas-salvas').expect(200);
      expect(salvas.body.map((r: { id: string }) => r.id)).toContain('REC-007');

      expect((await salvar().expect(200)).body.salva).toBe(false);

      const depois = await pedir('/cozinha/receitas-salvas').expect(200);
      expect(depois.body.map((r: { id: string }) => r.id)).not.toContain('REC-007');
    });

    it('a lista diz quais estão salvas', async () => {
      await request(app.getHttpServer())
        .post('/cozinha/receitas/REC-003/salvar')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const lista = await pedir('/cozinha/receitas').expect(200);
      const receita = lista.body.receitas.find((r: { id: string }) => r.id === 'REC-003');
      expect(receita.salva).toBe(true);

      await request(app.getHttpServer())
        .post('/cozinha/receitas/REC-003/salvar')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    });

    it('as salvas são de cada pessoa', async () => {
      const email = `outro-salvo-${marca}@life.local`;
      const outro = await criarContaVerificada(app, { nome: 'Outro', email });

      await request(app.getHttpServer())
        .post('/cozinha/receitas/REC-010/salvar')
        .set('Authorization', `Bearer ${outro.accessToken}`)
        .expect(200);

      const minhas = await pedir('/cozinha/receitas-salvas').expect(200);
      expect(minhas.body.map((r: { id: string }) => r.id)).not.toContain('REC-010');

      await prisma.user.delete({ where: { id: outro.id } });
    });

    it('não salva receita que não existe', async () => {
      await request(app.getHttpServer())
        .post('/cozinha/receitas/REC-999/salvar')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });
  });

  describe('aprenda na cozinha', () => {
    it('lista os conteúdos sem o texto inteiro', async () => {
      const resposta = await pedir('/cozinha/ensinos').expect(200);

      expect(resposta.body.length).toBeGreaterThanOrEqual(6);
      for (const ensino of resposta.body) expect(ensino).not.toHaveProperty('conteudo');
    });

    it('o detalhe entrega o texto', async () => {
      const resposta = await pedir('/cozinha/ensinos/ENS-002').expect(200);

      expect(resposta.body.titulo).toBe('Agni e digestão');
      expect(resposta.body.conteudo.length).toBeGreaterThan(300);
    });

    it('não devolve conteúdo que não existe', async () => {
      await pedir('/cozinha/ensinos/ENS-999').expect(404);
    });
  });

  /**
   * COZ-04: categoria e objetivo viraram tabela para a equipe criar novos sem
   * deploy. O que estes testes guardam é o que pode dar errado nessa troca:
   * termo criado precisa valer de verdade no filtro, e apagar um termo em uso
   * levaria as receitas dele junto pela chave estrangeira.
   */
  describe('categorias e objetivos (COZ-04)', () => {
    const nomeDoTermo = `Pré-treino ${marca}`;
    let idDaCategoria = '';

    function doMaster(metodo: 'get' | 'post' | 'patch' | 'delete', caminho: string) {
      return request(app.getHttpServer())
        [metodo](caminho)
        .set('Authorization', `Bearer ${tokenDoMaster}`);
    }

    it('o app recebe só os termos ativos, na ordem que o painel definiu', async () => {
      for (const vocabulario of ['categorias', 'objetivos']) {
        const doApp = await pedir(`/cozinha/${vocabulario}`).expect(200);
        const doPainel = await doMaster('get', `/painel/cozinha/${vocabulario}`).expect(200);

        expect(doApp.body.length).toBeGreaterThanOrEqual(6);

        const esperado = doPainel.body
          .filter((termo: { ativo: boolean }) => termo.ativo)
          .map((termo: { slug: string }) => termo.slug);
        expect(doApp.body.map((termo: { slug: string }) => termo.slug)).toEqual(esperado);
      }
    });

    it('o app não recebe a contagem de uso nem o estado do termo', async () => {
      // São dados de bastidor: o aluno vê o filtro, não a administração dele.
      const resposta = await pedir('/cozinha/categorias').expect(200);
      for (const termo of resposta.body) {
        expect(termo).toMatchObject({ id: expect.any(String), slug: expect.any(String) });
        expect(termo).not.toHaveProperty('_count');
        expect(termo).not.toHaveProperty('ativo');
      }
    });

    it('aluno não mexe na taxonomia', async () => {
      await request(app.getHttpServer())
        .post('/painel/cozinha/categorias')
        .set('Authorization', `Bearer ${token}`)
        .send({ nome: 'Da minha cabeça' })
        .expect(403);
    });

    it('o master cria uma categoria e ela já filtra', async () => {
      const criada = await doMaster('post', '/painel/cozinha/categorias')
        .send({ nome: nomeDoTermo, icone: 'flash-outline', ordem: 9 })
        .expect(201);

      idDaCategoria = criada.body.id as string;
      // O slug nasce do nome, sem acento e sem maiúscula.
      expect(criada.body.slug).toBe(`pre-treino-${marca}`);

      // Antes de existir, o filtro era recusado; agora responde (vazio, porque
      // nenhuma receita usa a categoria ainda) em vez de dar 400.
      const resposta = await pedir(`/cozinha/receitas?categoria=${criada.body.slug}`).expect(200);
      expect(resposta.body.receitas).toHaveLength(0);
    });

    it('recusa nome repetido sem olhar maiúscula nem acento', async () => {
      await doMaster('post', '/painel/cozinha/categorias')
        .send({ nome: nomeDoTermo.toUpperCase().replace('É', 'E') })
        .expect(409);
    });

    it('desativar tira o filtro do ar sem apagar o termo', async () => {
      const slug = `pre-treino-${marca}`;
      await doMaster('patch', `/painel/cozinha/categorias/${idDaCategoria}`)
        .send({ ativo: false })
        .expect(200);

      await pedir(`/cozinha/receitas?categoria=${slug}`).expect(400);

      const lista = await pedir('/cozinha/categorias').expect(200);
      expect(lista.body.some((termo: { slug: string }) => termo.slug === slug)).toBe(false);

      // No painel ele continua visível, para poder voltar.
      const doPainel = await doMaster('get', '/painel/cozinha/categorias').expect(200);
      expect(doPainel.body.some((termo: { slug: string }) => termo.slug === slug)).toBe(true);
    });

    it('apagar categoria em uso é recusado', async () => {
      const emUso = await prisma.recipeCategory.findUnique({ where: { slug: 'chas' } });
      await doMaster('delete', `/painel/cozinha/categorias/${emUso?.id}`).expect(409);

      // A receita continua lá: a recusa não é um aviso, é uma barreira.
      await pedir('/cozinha/receitas?categoria=chas').expect(200);
    });

    it('apagar termo que ninguém usa funciona', async () => {
      await doMaster('delete', `/painel/cozinha/categorias/${idDaCategoria}`).expect(200);
      await doMaster('delete', `/painel/cozinha/categorias/${idDaCategoria}`).expect(404);
    });

    it('nome sem letra nem número não vira termo', async () => {
      await doMaster('post', '/painel/cozinha/objetivos').send({ nome: '###' }).expect(409);
    });
  });
});
