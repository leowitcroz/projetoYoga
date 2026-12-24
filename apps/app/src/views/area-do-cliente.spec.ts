import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Conteudo, ResultadoDia } from '@life/shared';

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

vi.mock('@/servicos/api', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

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

/** Respondeu as sete perguntas e escolheu o tempo: a Home mostra a prática. */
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

function montar() {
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
