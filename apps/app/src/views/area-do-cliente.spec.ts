import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Conteudo, MeuProgresso, ResultadoDia } from '@life/shared';

/**
 * A Home (HOME-01 a HOME-06).
 *
 * O mock devolve a resposta **inteira** de `GET /hoje`, tipada como
 * `ResultadoDia`. Na Fase 3, um mock recortado — que omitia justamente as
 * chaves que a API real manda — escondeu por semanas um editor que não
 * salvava. Aqui o compilador não deixa recortar.
 */

const push = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}));

/**
 * A API é mockada no `chamar`, e não no serviço: assim o `pratica-de-hoje`
 * real roda, inclusive o caminho em que a resposta do `PUT /checkin/contexto`
 * substitui a recomendação que estava na tela.
 */
const chamar = vi.fn();

/** O que o Ionic chama quando a aba volta a ficar visível. */
let reentrar: (() => unknown) | undefined;

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

vi.mock('@ionic/vue', async () => {
  const real = await vi.importActual<typeof import('@ionic/vue')>('@ionic/vue');
  return {
    ...real,
    onIonViewWillEnter: (acao: () => unknown) => {
      reentrar = acao;
    },
  };
});

import AreaDoClientePage from './AreaDoClientePage.vue';
import { checkin, diaDeHoje } from '@/servicos/checkin-do-dia';
import { recomendacao, responderContexto } from '@/servicos/pratica-de-hoje';
import { sessao } from '@/servicos/sessao';

function conteudo(id: string, titulo: string): Conteudo {
  return {
    id,
    titulo,
    tipo: 'pratica',
    modalidade: 'hatha',
    duracaoMin: 20,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'asanas',
    objetivos: { mobilidade: 3 },
    caracteristicas: {
      intensidade: 2,
      mobilidade: 3,
      respiracaoCalma: 2,
      yogaNidra: 0,
      relaxamento: 2,
      ativacao: 2,
    },
    aprovado: true,
  };
}

/** A resposta completa de `GET /hoje`, com as etapas 7, 8 e 9 preenchidas. */
function respostaCompleta(): ResultadoDia {
  return {
    principal: {
      conteudo: conteudo('PRA-01', 'Hatha suave para a manhã'),
      scoreFinal: 88,
      explicacao: 'Escolhida porque você dormiu pouco e pediu 20 minutos.',
    },
    alternativa: {
      conteudo: { ...conteudo('PRA-02', 'Respiração guiada'), modalidade: 'pranayama' },
      scoreFinal: 71,
      explicacao: 'Uma opção mais curta, se preferir.',
    },
    descoberta: {
      conteudo: { ...conteudo('PRA-09', 'Yoga nidra para desacelerar'), modalidade: 'nidra' },
      scoreFinal: 54,
      explicacao: 'Você ainda não experimentou esta modalidade.',
    },
    estadoFuncional: 'recuperacao',
    jaPraticouHoje: false,
    aprendaHoje: {
      aulaId: 'AULA-03',
      motivo: 'Entenda o que você acabou de praticar',
      regra: 'APR-007',
    },
    ayurvedaHoje: { orientacaoId: 'ORI-02', confianca: 2 },
    cozinhaHoje: { receitaIds: ['REC-01', 'REC-04'], excluidasPorAlergia: 1 },
    jornada: {
      objetivoEstrategico: 'mobilidade',
      sessoesPorSemana: 3,
      sessoesFeitasNaSemana: 1,
      emRecuperacao: false,
      regras: ['JOR-001', 'JOR-002'],
    },
    auditoria: {
      versaoConfig: 'v1',
      estadoFuncional: 'recuperacao',
      modoConservador: false,
      totalNoCatalogo: 12,
      candidatosConsiderados: 7,
      exclusoes: [],
      ranking: [],
    },
  };
}

/** O progresso de quem ainda não tem pergunta de revisão para responder. */
function progressoVazio(): MeuProgresso {
  return {
    praticas: 0,
    diasSeguidos: 0,
    minutosTotais: 0,
    aulasConcluidas: 0,
    receitasSalvas: 0,
    semana: { feitas: 0, meta: 3 },
  };
}

/** Respondeu as sete perguntas e escolheu o tempo: a Home mostra a prática. */
/**
 * Os caminhos que a tela pediu, fora o do progresso.
 *
 * A Home lê `/eu/progresso` uma vez ao montar, por causa do EU-03; o que
 * estes testes vigiam é o que ela pede do dia — e de quando em quando.
 */
function caminhosPedidos(): string[] {
  return chamar.mock.calls
    .map(([caminho]) => String(caminho))
    .filter((caminho) => !caminho.startsWith('/eu/'));
}

function checkinCompleto(dia = diaDeHoje()) {
  checkin.dia = dia;
  checkin.respostas = {
    sono: 'ruim',
    energia: 'baixa',
    corpo: 'cansado',
    dor: 'nenhuma',
    estresse: 'tranquilo',
    digestao: 'normal',
    humor: 'equilibrado',
  };
  checkin.localDaDor = undefined;
  checkin.tempo = 20;
}

/**
 * Monta a Home.
 *
 * O `progresso` é o que `GET /eu/progresso` devolve: a Home só o lê por causa
 * da revisão de objetivo (EU-03), e por isso o padrão é não ter revisão
 * nenhuma pendente.
 */
function montar(progresso: Partial<MeuProgresso> = {}) {
  const resposta = chamar.getMockImplementation();
  chamar.mockImplementation((caminho: string, opcoes?: unknown) =>
    caminho.startsWith('/eu/progresso')
      ? Promise.resolve({ ...progressoVazio(), ...progresso })
      : (resposta?.(caminho, opcoes) ?? Promise.resolve(respostaCompleta())),
  );

  return mount(AreaDoClientePage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
        CapaDaPratica: { template: '<div class="capa-stub" />' },
      },
    },
  });
}

describe('Área do cliente (Home)', () => {
  beforeEach(async () => {
    localStorage.clear();
    push.mockClear();
    chamar.mockReset();
    reentrar = undefined;
    recomendacao.value = null;
    sessao.value = {
      accessToken: 'a',
      refreshToken: 'r',
      expiraEm: Date.now() + 60_000,
      usuario: { id: 'u1', nome: 'Leonardo Teste', email: 'leo@life.local' },
    };
    checkinCompleto();
    // O check-in de hoje precisa estar no aparelho: a tela o recarrega ao abrir.
    localStorage.setItem(
      'CapacitorStorage.life.checkin.u1',
      JSON.stringify({ dia: checkin.dia, respostas: checkin.respostas, tempo: 20 }),
    );
  });

  /**
   * HOME-05 e CHK-02 na aba que nunca desmonta.
   *
   * A Home é página de aba dentro do `ion-router-outlet`: o Ionic a mantém
   * montada enquanto a pessoa vai à ficha da prática e volta. O que foi
   * colocado em `onMounted` roda uma vez só por sessão de app — ou seja,
   * nunca nos dois cenários que esses requisitos descrevem.
   */
  describe('a aba volta a ficar visível', () => {
    it('HOME-05: depois de praticar, a Home relê a recomendação', async () => {
      recomendacao.value = respostaCompleta();
      const tela = montar();
      await flushPromises();

      expect(tela.find('[data-secao="pratica"]').text()).not.toContain('Você já praticou hoje');

      // A pessoa foi à ficha, concluiu, mandou o feedback e voltou.
      chamar.mockResolvedValue({ ...respostaCompleta(), jaPraticouHoje: true });
      await reentrar?.();
      await flushPromises();

      expect(caminhosPedidos()).toEqual([`/hoje?dia=${checkin.dia}`]);
      expect(tela.find('[data-secao="pratica"]').text()).toContain('Você já praticou hoje');
    });

    it('relê sem reenviar o check-in', async () => {
      // Reenviar o `PUT /checkin` a cada troca de aba gravaria por cima do
      // check-in do dia sem que a pessoa tivesse mudado resposta nenhuma.
      recomendacao.value = respostaCompleta();
      montar();
      await flushPromises();

      chamar.mockResolvedValue(respostaCompleta());
      await reentrar?.();
      await flushPromises();

      expect(caminhosPedidos()).not.toContain('/checkin');
    });

    it('não pede nada quando ainda não há recomendação na tela', async () => {
      montar();
      await flushPromises();

      await reentrar?.();
      await flushPromises();

      expect(caminhosPedidos()).toEqual([]);
    });

    it('CHK-02: virou o dia com o app aberto, a tela volta a perguntar', async () => {
      // O caso que o requisito descreve: app aberto na aba Hoje às 23h50,
      // olhado de novo à 00h10. Nada remonta a página.
      recomendacao.value = respostaCompleta();
      const tela = montar();
      await flushPromises();
      expect(tela.find('.resumo').exists()).toBe(true);

      localStorage.setItem(
        'CapacitorStorage.life.checkin.u1',
        JSON.stringify({ dia: '2020-01-01', respostas: checkin.respostas, tempo: 20 }),
      );

      await reentrar?.();
      await flushPromises();

      expect(recomendacao.value).toBeNull();
      expect(tela.find('.carrossel').exists()).toBe(true);
      // E não pediu recomendação nova: não há check-in de hoje para pedir.
      expect(caminhosPedidos()).toEqual([]);
    });

    it('CHK-02: o dia guardado passa a ser o de hoje, e não o de ontem', async () => {
      // Sem isto, tocar em "Recomendar minha prática" depois da virada manda
      // `PUT /checkin` com o dia de ontem e grava por cima do check-in de lá.
      const tela = montar();
      await flushPromises();

      localStorage.setItem(
        'CapacitorStorage.life.checkin.u1',
        JSON.stringify({ dia: '2020-01-01', respostas: checkin.respostas, tempo: 20 }),
      );

      await reentrar?.();
      await flushPromises();

      expect(checkin.dia).toBe(diaDeHoje());
      expect(tela.find('.resumo').exists()).toBe(false);
    });
  });

  it('HOME-04: mostra os três cards secundários abaixo da prática', async () => {
    recomendacao.value = respostaCompleta();
    const tela = montar();
    await flushPromises();

    const cards = tela.findAll('[data-card]').map((item) => item.attributes('data-card'));
    expect(cards).toEqual(['aprenda', 'ayurveda', 'cozinha']);
    expect(tela.text()).toContain('Entenda o que você acabou de praticar');
  });

  it('HOME-04: esconde o card cujo acervo veio vazio', async () => {
    // Sem receita aprovada no acervo, a etapa 9 não responde. A tela não pode
    // mostrar um card vazio nem deixar um buraco no lugar dele.
    const resposta = respostaCompleta();
    delete resposta.cozinhaHoje;
    recomendacao.value = resposta;

    const tela = montar();
    await flushPromises();

    const cards = tela.findAll('[data-card]').map((item) => item.attributes('data-card'));
    expect(cards).toEqual(['aprenda', 'ayurveda']);
  });

  it('HOME-04: esconde o card de receita quando não veio receita nenhuma', async () => {
    // A etapa 9 sempre responde, com lista vazia inclusive: a API nunca omite
    // `cozinhaHoje`. Em instalação sem receita aprovada — o estado de toda
    // instalação nova — o card diria "Nada combinando com o seu dia hoje" e
    // levaria a uma aba vazia.
    const resposta = respostaCompleta();
    resposta.cozinhaHoje = { receitaIds: [], excluidasPorAlergia: 0 };
    recomendacao.value = resposta;

    const tela = montar();
    await flushPromises();

    const cards = tela.findAll('[data-card]').map((item) => item.attributes('data-card'));
    expect(cards).toEqual(['aprenda', 'ayurveda']);
  });

  it('COZ-01: sem receita na lista mas com alguma escondida, o card avisa', async () => {
    // Aqui o card tem o que dizer: a lista veio vazia porque a alergia tirou
    // tudo, e esconder calado deixaria a Home menor sem explicação.
    const resposta = respostaCompleta();
    resposta.cozinhaHoje = { receitaIds: [], excluidasPorAlergia: 3 };
    recomendacao.value = resposta;

    const tela = montar();
    await flushPromises();

    const card = tela.find('[data-card="cozinha"]');
    expect(card.exists()).toBe(true);
    expect(card.text()).toContain('alérgeno');
  });

  it('seção 9: o card de Ayurveda se identifica como leitura tradicional', async () => {
    // A moldura não pode morar só na tela de destino: o que a pessoa lê na
    // Home já é a leitura ayurvédica.
    recomendacao.value = respostaCompleta();

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-card="ayurveda"]').text().toLowerCase()).toContain('tradicional');
  });

  it('HOME-06: mostra Explore algo novo quando o motor manda descoberta', async () => {
    recomendacao.value = respostaCompleta();
    const tela = montar();
    await flushPromises();

    const secao = tela.find('[data-secao="descoberta"]');
    expect(secao.exists()).toBe(true);
    expect(secao.text()).toContain('Yoga nidra para desacelerar');
    // SEG-R02: convite a experimentar, nunca ordem nem promessa.
    expect(secao.text()).toContain('Se tiver vontade');
  });

  it('HOME-06: não mostra a seção quando não há descoberta', async () => {
    const resposta = respostaCompleta();
    delete resposta.descoberta;
    recomendacao.value = resposta;

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-secao="descoberta"]').exists()).toBe(false);
  });

  it('HOME-05: depois de praticar, a prática do dia aparece como concluída', async () => {
    recomendacao.value = { ...respostaCompleta(), jaPraticouHoje: true };
    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-secao="pratica"]').text()).toContain('Você já praticou hoje');
  });

  it('CHK-02: passada a meia-noite, pede o check-in de novo', async () => {
    // Check-in de ontem no aparelho e a recomendação de ontem ainda em memória
    // (o app ficou aberto a noite toda): a tela volta a perguntar em vez de
    // mostrar como "hoje" o que foi decidido ontem.
    recomendacao.value = respostaCompleta();
    localStorage.setItem(
      'CapacitorStorage.life.checkin.u1',
      JSON.stringify({ dia: '2020-01-01', respostas: checkin.respostas, tempo: 20 }),
    );

    const tela = montar();
    await flushPromises();

    expect(tela.find('.carrossel').exists()).toBe(true);
    expect(tela.find('.resumo').exists()).toBe(false);
    expect(tela.find('[data-secao="pratica"]').exists()).toBe(false);
  });
});

/**
 * MOT-18 / F4.9 — a pergunta adaptativa.
 *
 * O motor só pergunta quando a resposta muda a escolha. A pergunta fica
 * **acima** da prática: lê-la depois seria ler a recomendação que a resposta
 * ainda vai derrubar.
 */
describe('Pergunta adaptativa na Home (MOT-18)', () => {
  const PERGUNTA = {
    id: 'refeicao-recente' as const,
    pergunta: 'Você fez uma refeição principal nas últimas duas horas?',
    explicacao: 'A prática de hoje tem posturas que pedem o estômago mais leve.',
    opcoes: [
      { valor: true, rotulo: 'Sim, comi há pouco' },
      { valor: false, rotulo: 'Não, faz mais tempo' },
    ],
  };

  beforeEach(() => {
    localStorage.clear();
    push.mockClear();
    chamar.mockReset();
    recomendacao.value = null;
    sessao.value = {
      accessToken: 'a',
      refreshToken: 'r',
      expiraEm: Date.now() + 60_000,
      usuario: { id: 'u1', nome: 'Leonardo Teste', email: 'leo@life.local' },
    };
    checkinCompleto();
    localStorage.setItem(
      'CapacitorStorage.life.checkin.u1',
      JSON.stringify({ dia: checkin.dia, respostas: checkin.respostas, tempo: 20 }),
    );
  });

  it('MOT-18: mostra a pergunta pendente quando o motor manda uma', async () => {
    recomendacao.value = { ...respostaCompleta(), perguntaPendente: PERGUNTA };

    const tela = montar();
    await flushPromises();

    const secao = tela.find('[data-secao="pergunta"]');
    expect(secao.exists()).toBe(true);
    expect(secao.text()).toContain('refeição principal nas últimas duas horas');
    expect(secao.text()).toContain('estômago mais leve');
    expect(secao.findAll('button').map((item) => item.text())).toEqual([
      'Sim, comi há pouco',
      'Não, faz mais tempo',
    ]);
  });

  it('MOT-18: responder refaz a recomendação sem recarregar a tela', async () => {
    recomendacao.value = { ...respostaCompleta(), perguntaPendente: PERGUNTA };

    const outraPratica = respostaCompleta();
    outraPratica.principal = {
      conteudo: conteudo('PRA-77', 'Alongamento de pé'),
      scoreFinal: 80,
      explicacao: 'Trocada porque você comeu há pouco.',
    };
    chamar.mockResolvedValue(outraPratica);

    const tela = montar();
    await flushPromises();

    await tela.find('[data-secao="pergunta"] button').trigger('click');
    await flushPromises();

    expect(chamar).toHaveBeenCalledWith('/checkin/contexto', {
      metodo: 'PUT',
      corpo: { dia: checkin.dia, refeicaoRecente: true },
    });
    expect(tela.find('[data-secao="pratica"]').text()).toContain('Alongamento de pé');
    expect(tela.find('[data-secao="pergunta"]').exists()).toBe(false);
  });

  it('MOT-18: não mostra pergunta nenhuma quando o motor não manda', async () => {
    recomendacao.value = respostaCompleta();

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-secao="pergunta"]').exists()).toBe(false);
  });

  it('MOT-18: a pergunta vem antes da prática na tela', async () => {
    // Ordem importa: a resposta derruba a recomendação mostrada, e ler
    // primeiro o que vai mudar é ler informação que o app sabe ser provisória.
    recomendacao.value = { ...respostaCompleta(), perguntaPendente: PERGUNTA };

    const tela = montar();
    await flushPromises();

    const html = tela.html();
    const pergunta = html.indexOf('data-secao="pergunta"');
    const pratica = html.indexOf('data-secao="pratica"');

    expect(pergunta).toBeGreaterThan(-1);
    expect(pratica).toBeGreaterThan(-1);
    expect(pergunta).toBeLessThan(pratica);
  });

  it('MOT-18: a função do serviço devolve a recomendação refeita', async () => {
    const refeita = respostaCompleta();
    chamar.mockResolvedValue(refeita);

    const resultado = await responderContexto('2026-12-24', false);

    expect(chamar).toHaveBeenCalledWith('/checkin/contexto', {
      metodo: 'PUT',
      corpo: { dia: '2026-12-24', refeicaoRecente: false },
    });
    expect(resultado).toEqual(refeita);
    expect(recomendacao.value).toEqual(refeita);
  });
});

/**
 * EU-03 — a pergunta do objetivo, quando a API diz que é hora.
 *
 * A Home é a tela que a pessoa abre; a revisão aparece nela, e não numa aba
 * que pode ficar meses sem visita.
 */
describe('Revisão do objetivo na Home (EU-03)', () => {
  beforeEach(() => {
    localStorage.clear();
    push.mockClear();
    chamar.mockReset();
    recomendacao.value = null;
    sessao.value = {
      accessToken: 'a',
      refreshToken: 'r',
      expiraEm: Date.now() + 60_000,
      usuario: { id: 'u1', nome: 'Leonardo Teste', email: 'leo@life.local' },
    };
    checkinCompleto();
  });

  it('pergunta pelo objetivo de hoje e some quando a pessoa responde', async () => {
    const tela = montar({ revisaoDeObjetivo: { objetivo: 'estresse' } });
    await flushPromises();

    const faixa = tela.find('[data-secao="revisao-objetivo"]');
    expect(faixa.text()).toContain('Reduzir estresse');

    await faixa.find('[data-acao="manter"]').trigger('click');
    await flushPromises();

    expect(chamar).toHaveBeenCalledWith('/eu/objetivo/revisao', {
      metodo: 'POST',
      corpo: { manter: true },
    });
    expect(tela.find('[data-secao="revisao-objetivo"]').exists()).toBe(false);
  });

  it('"quero ajustar" leva ao bloco de objetivos do perfil', async () => {
    chamar.mockImplementation((caminho: string) =>
      caminho === '/eu/objetivo/revisao'
        ? Promise.resolve({ revisado: true, irPara: '/tabs/eu/editar' })
        : Promise.resolve({ ...progressoVazio(), revisaoDeObjetivo: { objetivo: 'sono' } }),
    );

    const tela = montar({ revisaoDeObjetivo: { objetivo: 'sono' } });
    await flushPromises();

    await tela.find('[data-acao="ajustar"]').trigger('click');
    await flushPromises();

    expect(push).toHaveBeenCalledWith('/tabs/eu/editar');
  });

  it('sem revisão pendente, não há faixa nenhuma', async () => {
    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-secao="revisao-objetivo"]').exists()).toBe(false);
  });
});
