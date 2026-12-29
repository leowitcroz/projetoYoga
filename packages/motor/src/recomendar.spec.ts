import { describe, expect, it } from 'vitest';
import type { Conteudo } from '@life/shared';
import { CATALOGO_DE_TESTE } from './catalogo-de-teste.js';
import { ANA_T01, CHECKIN_NEUTRO, contextoDeTeste } from './contexto-de-teste.js';
import { recomendarDia } from './recomendar.js';

const NOITE = new Date(2026, 8, 28, 21, 0);
const MANHA = new Date(2026, 8, 28, 8, 0);

describe('CTX-004 — a Home só diz "já praticou hoje" para quem praticou', () => {
  const praticaDeHoje = (evento: 'CONCLUIDA' | 'INTERROMPIDA') =>
    recomendarDia(
      contextoDeTeste({ historico: [{ conteudoId: 'PRAT-001', dia: '2026-09-28', evento }] }),
      CATALOGO_DE_TESTE,
      { agora: NOITE },
    ).jaPraticouHoje;

  it('CTX-004: quem concluiu hoje já praticou', () => {
    expect(praticaDeHoje('CONCLUIDA')).toBe(true);
  });

  it('CTX-004: quem desistiu no meio não praticou hoje', () => {
    // O HOME-05 escreve "Você já praticou hoje" em cima disto. Desde o F6.3 a
    // `INTERROMPIDA` chega ao motor — sem o filtro, abrir o player e sair aos
    // três minutos fazia a Home afirmar à pessoa um fato falso sobre o dia dela.
    expect(praticaDeHoje('INTERROMPIDA')).toBe(false);
  });

  it('CTX-004: sem histórico de hoje, não praticou', () => {
    expect(
      recomendarDia(contextoDeTeste(), CATALOGO_DE_TESTE, { agora: NOITE }).jaPraticouHoje,
    ).toBe(false);
  });
});

describe('T01 — Ana, 47, básica: estresse alto, sono e energia baixos, 20 min', () => {
  const ana = ANA_T01;

  const resultado = recomendarDia(ana, CATALOGO_DE_TESTE, { agora: NOITE });

  it('recomenda prática suave ou respiração como principal', () => {
    const principal = resultado.principal?.conteudo;
    expect(principal).toBeDefined();
    expect(['hatha', 'pranayama', 'restaurativo', 'nidra', 'meditacao']).toContain(
      principal?.modalidade,
    );
    expect(principal?.demandaFisica).toBeLessThanOrEqual(2);
  });

  it('oferece Yoga Nidra como alternativa de outra natureza', () => {
    expect(resultado.alternativa).toBeDefined();
    expect(resultado.alternativa?.conteudo.modalidade).not.toBe(
      resultado.principal?.conteudo.modalidade,
    );
  });

  it('respeita os 20 minutos', () => {
    expect(resultado.principal?.conteudo.duracaoMin).toBeLessThanOrEqual(20);
    expect(resultado.alternativa?.conteudo.duracaoMin).toBeLessThanOrEqual(20);
  });

  it('lê o dia como recuperação ou tensão', () => {
    expect(['recuperacao', 'tensao', 'desaceleracao']).toContain(resultado.estadoFuncional);
  });

  it('explica a escolha sem prometer resultado', () => {
    const explicacao = resultado.principal?.explicacao ?? '';
    expect(explicacao.length).toBeGreaterThan(10);
    expect(explicacao).toMatch(/minutos/);
    expect(explicacao.toLowerCase()).not.toMatch(/cura|garante|resolve/);
  });
});

describe('T02 — Ricardo, 38, avançado: dor cervical, energia alta, gosta de invertidas', () => {
  const ricardo = contextoDeTeste({
    perfil: {
      objetivoPrincipal: 'forca',
      objetivosSecundarios: ['disposicao'],
      experiencia: { asanas: 'experiente', pranayama: 'regular' },
      modalidadesPreferidas: ['ashtanga', 'vinyasa'],
    },
    checkin: {
      sono: 'bom',
      energia: 'alta',
      corpo: 'disposto',
      dor: 'leve',
      regiaoDaDor: 'cervical',
      estresse: 'tranquilo',
      digestao: 'normal',
      humor: 'equilibrado',
      tempo: 45,
    },
  });

  const resultado = recomendarDia(ricardo, CATALOGO_DE_TESTE, { agora: MANHA });

  it('tira do ranking automático a carga cervical elevada', () => {
    const ids = resultado.auditoria.ranking.map((item) => item.conteudo.id);
    expect(ids).not.toContain('PRAT-025');

    const exclusao = resultado.auditoria.exclusoes.find((item) => item.conteudoId === 'PRAT-025');
    expect(exclusao?.regra).toContain('SEG-001');
  });

  it('ainda oferece prática dinâmica compatível', () => {
    expect(resultado.principal).toBeDefined();
    expect(resultado.principal?.conteudo.demandaFisica).toBeGreaterThanOrEqual(3);
  });

  it('a preferência dele não vence a segurança (SEG-R01)', () => {
    // Ashtanga é a modalidade preferida e tem invertida com carga cervical.
    const ids = resultado.auditoria.ranking.map((item) => item.conteudo.id);
    expect(ids).not.toContain('PRAT-023');
  });

  it('avisa sobre a dor antes de praticar', () => {
    expect(resultado.aviso).toBeDefined();
    expect(resultado.aviso).toMatch(/dor/i);
  });
});

describe('T03 — Helena, 52, iniciante: força e sono, com trilha em andamento', () => {
  const helena = contextoDeTeste({
    perfil: {
      objetivoPrincipal: 'mobilidade',
      objetivosSecundarios: ['sono'],
      experiencia: { asanas: 'basico', nidra: 'basico' },
      modalidadesPreferidas: ['mobilidade'],
    },
    checkin: { tempo: 30, sono: 'razoavel', energia: 'media' },
    historico: [
      { conteudoId: 'PRAT-010', dia: '2026-09-25', trilhaId: 'TRILHA-MOB-01', ordemTrilha: 1 },
    ],
  });

  const resultado = recomendarDia(helena, CATALOGO_DE_TESTE, { agora: MANHA });

  it('continua a trilha: a aula 2 vem como principal', () => {
    expect(resultado.principal?.conteudo.id).toBe('PRAT-011');
  });

  it('o bônus de continuidade aparece na auditoria (PER-008)', () => {
    const candidato = resultado.auditoria.ranking.find((item) => item.conteudo.id === 'PRAT-011');
    expect(candidato?.modificadores.map((item) => item.regra)).toContain('PER-008');
  });

  it('a explicação menciona a trilha', () => {
    expect(resultado.principal?.explicacao).toMatch(/trilha/i);
  });

  /**
   * Critério de saída da Fase 1. A aba 13 anota, para o T03, "Motor de Jornada
   * necessário" e "integra prática/aprender/ayurveda/cozinha": é este teste que
   * fecha essa lacuna.
   */
  it('T03: o planejamento semanal aparece e o objetivo se mantém num dia de sono ruim', () => {
    const diaRuim = contextoDeTeste({
      perfil: helena.perfil,
      historico: helena.historico,
      checkin: { ...helena.checkin, sono: 'ruim' },
    });

    const comSonoRuim = recomendarDia(diaRuim, CATALOGO_DE_TESTE, { agora: MANHA });

    // "Estado diário pode adaptar, não apagar" (JOR-001).
    expect(comSonoRuim.jornada?.objetivoEstrategico).toBe('mobilidade');
    expect(comSonoRuim.jornada?.emRecuperacao).toBe(true);
    expect(comSonoRuim.jornada?.sessoesPorSemana).toBeGreaterThanOrEqual(1);
    expect(comSonoRuim.jornada?.regras).toContain('JOR-005');
  });

  it('T03: as quatro camadas aparecem juntas quando o acervo vem', () => {
    // O check-in precisa produzir sinal ayurvédico, senão a etapa 8 devolve
    // `undefined` e o teste prometeria no nome uma camada que não prova.
    // Corpo cansado (AYU-006) e digestão pesada (AYU-009) são dois de kapha.
    const comSinais = contextoDeTeste({
      perfil: helena.perfil,
      historico: helena.historico,
      checkin: { ...helena.checkin, corpo: 'cansado', digestao: 'pesada' },
    });

    const integrado = recomendarDia(comSinais, CATALOGO_DE_TESTE, {
      agora: MANHA,
      acervo: {
        aulas: [
          {
            id: 'AULA-MOB-2',
            trilhaId: 'TRILHA-MOB-01',
            ordemTrilha: 2,
            temas: ['mobilidade'],
            nivel: 1,
          },
        ],
        orientacoes: [{ id: 'ORI-KAPHA', dosha: 'kapha', sinais: ['AYU-006', 'AYU-009'] }],
        receitas: [
          {
            id: 'REC-SONO',
            alergenos: [],
            objetivos: { sono: 5 },
            digestao: 'leve',
            doshas: [],
            horarios: [],
          },
        ],
      },
    });

    expect(integrado.principal).toBeDefined();
    expect(integrado.aprendaHoje?.aulaId).toBe('AULA-MOB-2');
    expect(integrado.ayurvedaHoje?.orientacaoId).toBe('ORI-KAPHA');
    expect(integrado.ayurvedaHoje?.confianca).toBe(2);
    expect(integrado.cozinhaHoje?.receitaIds).toEqual(['REC-SONO']);
    expect(integrado.jornada?.objetivoEstrategico).toBe('mobilidade');
  });
});

describe('etapas 7 a 9 e jornada no recomendarDia', () => {
  const contexto = contextoDeTeste({
    perfil: { objetivoPrincipal: 'sono', objetivosSecundarios: ['filosofia'] },
    historico: [{ conteudoId: 'PRAT-010', dia: '2026-09-27' }],
  });

  it('sem acervo, nenhuma das três etapas aparece', () => {
    // Compatibilidade: todo chamador de hoje continua recebendo o que recebia.
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.aprendaHoje).toBeUndefined();
    expect(resultado.ayurvedaHoje).toBeUndefined();
    expect(resultado.cozinhaHoje).toBeUndefined();
  });

  it('a jornada aparece mesmo sem acervo nenhum', () => {
    // Ela só depende do contexto: não há acervo de jornada para faltar.
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.jornada?.regras).toContain('JOR-002');
  });

  it('acervo com as listas vazias não inventa resultado', () => {
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, {
      agora: MANHA,
      acervo: { aulas: [], orientacoes: [], receitas: [] },
    });

    expect(resultado.aprendaHoje).toBeUndefined();
    expect(resultado.ayurvedaHoje).toBeUndefined();
    // Cozinha devolve objeto sempre: lista vazia é resposta, não ausência.
    expect(resultado.cozinhaHoje?.receitaIds).toEqual([]);
  });

  it('a etapa 7 usa a prática escolhida na etapa 6, não outra', () => {
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });
    const escolhida = resultado.principal?.conteudo.id;

    const comAulaLigada = recomendarDia(contexto, CATALOGO_DE_TESTE, {
      agora: MANHA,
      acervo: {
        aulas: [{ id: 'AULA-DA-ESCOLHIDA', temas: [], praticaRelacionadaId: escolhida, nivel: 1 }],
      },
    });

    expect(comAulaLigada.aprendaHoje?.aulaId).toBe('AULA-DA-ESCOLHIDA');
    expect(comAulaLigada.aprendaHoje?.regra).toBe('APR-007');
  });

  it('mesma entrada, mesma saída, com acervo', () => {
    const acervo = {
      receitas: [
        {
          id: 'A',
          alergenos: [],
          objetivos: { sono: 3 },
          digestao: 'leve',
          doshas: [],
          horarios: [],
        },
        { id: 'B', alergenos: [], objetivos: {}, digestao: 'media', doshas: [], horarios: [] },
      ],
    };
    const uma = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA, semente: 3, acervo });
    const outra = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA, semente: 3, acervo });

    expect(JSON.stringify(uma)).toBe(JSON.stringify(outra));
  });

  it('a etapa 8 chega ao resultado quando há sinais e orientação', () => {
    // Sem este teste, trocar a linha da etapa 8 em `recomendar.ts` por
    // `undefined` deixava a suíte inteira verde: todas as outras asserções
    // sobre `ayurvedaHoje` eram `toBeUndefined()`.
    const comSinais = contextoDeTeste({ checkin: { corpo: 'cansado', digestao: 'pesada' } });

    const resultado = recomendarDia(comSinais, CATALOGO_DE_TESTE, {
      agora: MANHA,
      acervo: { orientacoes: [{ id: 'ORI-K', dosha: 'kapha', sinais: ['AYU-006'] }] },
    });

    expect(resultado.ayurvedaHoje).toEqual({ orientacaoId: 'ORI-K', confianca: 2 });
  });

  it('alergia do perfil é respeitada pelo caminho completo', () => {
    // A garantia do F1.20 — "receita com alérgeno nunca aparece" — tem de valer
    // na saída de `recomendarDia`, não só na função isolada.
    const comAlergia = contextoDeTeste({ saude: { alergias: ['Glúten'] } });

    const resultado = recomendarDia(comAlergia, CATALOGO_DE_TESTE, {
      agora: MANHA,
      acervo: {
        receitas: [
          {
            id: 'COM',
            alergenos: ['gluten'],
            objetivos: {},
            digestao: 'leve',
            doshas: [],
            horarios: [],
          },
          { id: 'SEM', alergenos: [], objetivos: {}, digestao: 'leve', doshas: [], horarios: [] },
        ],
      },
    });

    expect(resultado.cozinhaHoje?.receitaIds).toEqual(['SEM']);
    expect(resultado.cozinhaHoje?.excluidasPorAlergia).toBe(1);
  });
});

describe('Garantias do motor', () => {
  const contexto = contextoDeTeste({
    perfil: { objetivoPrincipal: 'forca', experiencia: { asanas: 'experiente' } },
    saude: { consentida: true, condicoes: ['glaucoma'] },
    checkin: { tempo: 60, energia: 'alta' },
  });

  it('conteúdo bloqueado nunca aparece em nenhuma saída', () => {
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });
    const saidas = [resultado.principal?.conteudo.id, resultado.alternativa?.conteudo.id];
    const ranking = resultado.auditoria.ranking.map((item) => item.conteudo.id);

    for (const invertida of ['PRAT-023', 'PRAT-025']) {
      expect(saidas).not.toContain(invertida);
      expect(ranking).not.toContain(invertida);
    }
  });

  it('a mesma entrada devolve sempre a mesma saída', () => {
    const primeira = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA, semente: 7 });
    const segunda = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA, semente: 7 });

    expect(JSON.stringify(primeira)).toBe(JSON.stringify(segunda));
  });

  it('a ordem do catálogo não muda o resultado', () => {
    const invertido = [...CATALOGO_DE_TESTE].reverse();

    const normal = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });
    const embaralhado = recomendarDia(contexto, invertido, { agora: MANHA });

    expect(embaralhado.principal?.conteudo.id).toBe(normal.principal?.conteudo.id);
  });

  it('MOT-10: a auditoria mostra filtros, pontuação e versão da configuração', () => {
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });
    const { auditoria } = resultado;

    expect(auditoria.versaoConfig).toBe('v1');
    expect(auditoria.totalNoCatalogo).toBe(CATALOGO_DE_TESTE.length);
    expect(auditoria.exclusoes.length).toBeGreaterThan(0);
    expect(auditoria.exclusoes.every((item) => item.regra && item.motivo)).toBe(true);

    const primeiro = auditoria.ranking[0];
    expect(primeiro?.criterios.estado).toBeGreaterThanOrEqual(0);
    expect(primeiro?.scoreFinal).toBeGreaterThan(0);
  });

  it('o score fica entre 0 e 100 mesmo com os modificadores', () => {
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    for (const candidato of resultado.auditoria.ranking) {
      expect(candidato.scoreBase).toBeGreaterThanOrEqual(0);
      expect(candidato.scoreBase).toBeLessThanOrEqual(100);
      expect(candidato.scoreFinal).toBeGreaterThanOrEqual(0);
      expect(candidato.scoreFinal).toBeLessThanOrEqual(110);
    }
  });

  it('quando nada sobra, o motor devolve vazio em vez de inventar', () => {
    // Iniciante diante de um catálogo só de conteúdo especializado.
    const iniciante = contextoDeTeste({ perfil: { experiencia: { asanas: 'nunca' } } });
    const soAvancado = CATALOGO_DE_TESTE.filter((item) => item.nivelTecnico >= 4);

    const resultado = recomendarDia(iniciante, soAvancado, { agora: MANHA });

    expect(resultado.principal).toBeUndefined();
    expect(resultado.alternativa).toBeUndefined();
    expect(resultado.auditoria.candidatosConsiderados).toBe(0);
  });

  it('F1.21: 1.200 conteúdos são processados em menos de 100 ms', () => {
    const grande: Conteudo[] = [];
    for (let i = 0; i < 1200; i += 1) {
      const base = CATALOGO_DE_TESTE[i % CATALOGO_DE_TESTE.length] as Conteudo;
      grande.push({ ...base, id: `${base.id}-${i}` });
    }

    const comecou = performance.now();
    recomendarDia(contexto, grande, { agora: MANHA });
    const levou = performance.now() - comecou;

    expect(levou).toBeLessThan(100);
  });
});

describe('MOT-03 — a adequação vence o relógio', () => {
  const experiente = {
    objetivoPrincipal: 'estresse' as const,
    experiencia: {
      asanas: 'experiente' as const,
      nidra: 'experiente' as const,
      pranayama: 'experiente' as const,
      meditacao: 'experiente' as const,
    },
  };

  it('com tempo de sobra, entrega uma prática do tamanho pedido', () => {
    const contexto = contextoDeTeste({
      perfil: experiente,
      checkin: { tempo: 30, sono: 'razoavel', energia: 'media', corpo: 'normal' },
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.principal?.conteudo.duracaoMin).toBeGreaterThanOrEqual(25);
  });

  it('num dia de recuperação, aceita uma prática mais curta se for a certa', () => {
    // Uma hora disponível, mas o corpo pedindo descanso: entre uma prática
    // longa e intensa e uma curta e suave, quem ganha é a suave.
    const contexto = contextoDeTeste({
      perfil: experiente,
      checkin: {
        tempo: 60,
        sono: 'ruim',
        energia: 'baixa',
        corpo: 'cansado',
        estresse: 'alto',
      },
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });
    const escolhida = resultado.principal?.conteudo;

    expect(escolhida).toBeDefined();
    expect(escolhida?.demandaFisica).toBeLessThanOrEqual(2);
    expect(escolhida?.duracaoMin).toBeLessThan(55);
  });

  it('e avisa que a prática é mais curta que o tempo reservado', () => {
    const contexto = contextoDeTeste({
      perfil: experiente,
      checkin: { tempo: 60, sono: 'ruim', energia: 'baixa', corpo: 'cansado', estresse: 'alto' },
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.aviso).toContain('60 minutos');
    expect(resultado.auditoria.ajusteDeTempo).toBeDefined();
  });

  it('quando existe a prática certa do tamanho certo, usa o tempo todo', () => {
    const contexto = contextoDeTeste({
      perfil: { ...experiente, objetivoPrincipal: 'forca' },
      checkin: { tempo: 60, sono: 'bom', energia: 'alta', corpo: 'disposto' },
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.principal?.conteudo.duracaoMin).toBe(60);
    expect(resultado.aviso).toBeUndefined();
  });

  it('prefere a prática que serve ao objetivo, mesmo sendo mais curta', () => {
    // Com 45 minutos existe Hatha clássico (45 min, força 3), mas "Força e
    // estabilidade" (30 min, força 5) atende melhor o objetivo — e ganha.
    const contexto = contextoDeTeste({
      perfil: { ...experiente, objetivoPrincipal: 'forca' },
      checkin: { tempo: 45, sono: 'bom', energia: 'alta', corpo: 'disposto' },
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });
    const escolhida = resultado.principal?.conteudo;

    expect(escolhida?.objetivos.forca).toBe(5);
    expect(escolhida?.duracaoMin).toBeLessThan(45);
    // E a pessoa é avisada de que sobra tempo, em vez de ficar no escuro.
    expect(resultado.aviso).toContain('45 minutos');
  });
});

describe('Repetição e continuidade (MOT-07)', () => {
  it('praticar ontem derruba a pontuação do mesmo conteúdo', () => {
    const base = contextoDeTeste({
      perfil: { objetivoPrincipal: 'mobilidade', experiencia: { asanas: 'regular' } },
      checkin: { tempo: 20 },
    });
    const comOntem = contextoDeTeste({
      perfil: { objetivoPrincipal: 'mobilidade', experiencia: { asanas: 'regular' } },
      checkin: { tempo: 20 },
      historico: [{ conteudoId: 'PRAT-010', dia: '2026-09-27' }],
    });

    const hoje = new Date(2026, 8, 28, 8, 0);
    const semHistorico = recomendarDia(base, CATALOGO_DE_TESTE, { agora: hoje });
    const comHistorico = recomendarDia(comOntem, CATALOGO_DE_TESTE, { agora: hoje });

    const antes = semHistorico.auditoria.ranking.find((i) => i.conteudo.id === 'PRAT-010');
    const depois = comHistorico.auditoria.ranking.find((i) => i.conteudo.id === 'PRAT-010');

    expect(depois?.scoreFinal).toBeLessThan(antes?.scoreFinal ?? 0);
    expect(depois?.modificadores.map((m) => m.regra)).toContain('MOD-repeticao-ontem');
  });
});

describe('MOT-18 — pergunta adaptativa (CTX-001)', () => {
  const avancado = {
    objetivoPrincipal: 'forca' as const,
    experiencia: { asanas: 'experiente' as const },
  };
  const diaDisposto = { tempo: 30, sono: 'bom' as const, energia: 'alta' as const };

  it('pergunta quando a prática que ganhou pede estômago vazio', () => {
    const contexto = contextoDeTeste({ perfil: avancado, checkin: diaDisposto });
    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    if (resultado.principal?.conteudo.sensivelAposRefeicao) {
      expect(resultado.perguntaPendente?.id).toBe('refeicao-recente');
      expect(resultado.perguntaPendente?.opcoes).toHaveLength(2);
    } else {
      // Se a escolhida não é sensível, não há o que perguntar.
      expect(resultado.perguntaPendente).toBeUndefined();
    }
  });

  it('não pergunta duas vezes: quem já respondeu não é interrompido', () => {
    const contexto = contextoDeTeste({
      perfil: avancado,
      checkin: { ...diaDisposto, refeicaoRecente: false },
    });

    expect(
      recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA }).perguntaPendente,
    ).toBeUndefined();
  });

  it('quem comeu há pouco não recebe prática que pede estômago vazio', () => {
    const contexto = contextoDeTeste({
      perfil: avancado,
      checkin: { ...diaDisposto, refeicaoRecente: true },
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.principal?.conteudo.sensivelAposRefeicao).not.toBe(true);
    expect(resultado.alternativa?.conteudo.sensivelAposRefeicao).not.toBe(true);
  });

  it('não pergunta quando não existe alternativa: a resposta não mudaria nada', () => {
    const soSensiveis = CATALOGO_DE_TESTE.filter((item) => item.sensivelAposRefeicao);
    const contexto = contextoDeTeste({ perfil: avancado, checkin: { ...diaDisposto, tempo: 60 } });

    const resultado = recomendarDia(contexto, soSensiveis, { agora: MANHA });
    expect(resultado.perguntaPendente).toBeUndefined();
  });
});

describe('PER-008 — a ordem da trilha', () => {
  it('quem nunca praticou a trilha não recebe a aula 2 antes da aula 1', () => {
    // Enquanto o bônus de continuidade ia para a aula 1 de toda trilha, eram
    // esses +10 que, sem querer, seguravam a ordem de entrada. Tirado o bônus,
    // a aula 2 (base 67,86) passou à frente da aula 1 (66,86) só por ter score
    // base maior — e quem nunca praticou recebia a segunda aula de uma trilha
    // como prática do dia. A etapa 7 já trata ordem como pré-requisito; a
    // prática do dia não tratava.
    const contexto = contextoDeTeste({
      perfil: {
        objetivoPrincipal: 'mobilidade',
        objetivosSecundarios: [],
        experiencia: { asanas: 'basico' },
        modalidadesPreferidas: [],
      },
      checkin: { ...CHECKIN_NEUTRO, tempo: 30 },
      historico: [],
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    // PRAT-011 é a aula 2 da TRILHA-MOB-01.
    expect(resultado.principal?.conteudo.id).not.toBe('PRAT-011');
    expect(resultado.auditoria.exclusoes).toContainEqual({
      conteudoId: 'PRAT-011',
      regra: 'PER-008',
      motivo: 'É a aula 2 de uma trilha que você ainda não começou',
    });
  });

  it('quem concluiu a aula 1 passa a receber a aula 2', () => {
    const contexto = contextoDeTeste({
      perfil: {
        objetivoPrincipal: 'mobilidade',
        objetivosSecundarios: [],
        experiencia: { asanas: 'basico' },
        modalidadesPreferidas: [],
      },
      checkin: { ...CHECKIN_NEUTRO, tempo: 30 },
      historico: [
        {
          conteudoId: 'PRAT-010',
          dia: '2026-12-20',
          trilhaId: 'TRILHA-MOB-01',
          ordemTrilha: 1,
          evento: 'CONCLUIDA',
        },
      ],
    });

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, { agora: MANHA });

    expect(resultado.auditoria.exclusoes.map((item) => item.conteudoId)).not.toContain('PRAT-011');
    expect(resultado.principal?.conteudo.id).toBe('PRAT-011');
  });
});

describe('MOT-03 — quem reservou tempo recebe prática do tamanho do tempo', () => {
  /**
   * O caso que Leonardo encontrou testando no celular, em 29/12/2026: bem em
   * tudo, 60 minutos reservados, e o motor devolveu uma prática de 20.
   *
   * A auditoria mostrou que a prática longa tinha score **base maior** e
   * perdia pelo modificador: `PER-008 +10` de continuidade de trilha cancelava
   * exatamente o `MOT-03 -10` da penalidade de tempo, porque
   * `penalidadeMaxima` (15) vezes a sobra de dois terços dá 10 — o mesmo
   * número. O tempo saía da decisão por coincidência aritmética.
   *
   * O teste prende o efeito, não o número: a prática escolhida precisa usar
   * pelo menos metade do tempo que a pessoa separou.
   */
  const bemComUmaHora = contextoDeTeste({
    perfil: {
      objetivoPrincipal: 'mobilidade',
      objetivosSecundarios: ['forca', 'estresse'],
      experiencia: {
        asanas: 'experiente',
        pranayama: 'experiente',
        meditacao: 'experiente',
        nidra: 'experiente',
      },
      modalidadesPreferidas: ['hatha'],
    },
    checkin: {
      sono: 'bom',
      energia: 'alta',
      corpo: 'disposto',
      dor: 'nenhuma',
      estresse: 'tranquilo',
      digestao: 'normal',
      humor: 'equilibrado',
      tempo: 60,
    },
  });

  const resultado = recomendarDia(bemComUmaHora, CATALOGO_DE_TESTE, { agora: MANHA });

  it('quem está bem e reservou 60 minutos não recebe uma prática de 20', () => {
    expect(resultado.principal?.conteudo.duracaoMin).toBeGreaterThanOrEqual(30);
  });

  it('a continuidade da trilha não cancela a penalidade de tempo', () => {
    // Se os dois modificadores se anulam, o tempo deixa de existir como
    // critério: é o defeito de origem, e não um detalhe do catálogo.
    const porId = new Map(
      resultado.auditoria.ranking.map((item) => [item.conteudo.id, item] as const),
    );

    for (const candidato of porId.values()) {
      const tempo = candidato.modificadores.find((item) => item.regra === 'MOT-03');
      const trilha = candidato.modificadores.find((item) => item.regra === 'PER-008');
      if (!tempo || !trilha) continue;

      expect(tempo.pontos + trilha.pontos).toBeLessThan(0);
    }
  });
});
