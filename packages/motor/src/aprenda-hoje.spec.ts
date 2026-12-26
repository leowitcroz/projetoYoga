import { describe, expect, it } from 'vitest';
import type { AulaDoAcervo, PraticaRecomendada } from '@life/shared';
import { aprendaHoje } from './aprenda-hoje.js';
import { CONFIG_V1 } from './configuracao.js';
import { contextoDeTeste } from './contexto-de-teste.js';
import { CATALOGO_DE_TESTE } from './catalogo-de-teste.js';

/** Trilha de três aulas, para o teste poder parar no meio dela. */
const TRILHA: AulaDoAcervo[] = [
  { id: 'AULA-T1', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 1, temas: ['filosofia'], nivel: 1 },
  { id: 'AULA-T2', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 2, temas: ['filosofia'], nivel: 2 },
  { id: 'AULA-T3', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 3, temas: ['filosofia'], nivel: 3 },
];

const AULA_DA_PRATICA: AulaDoAcervo = {
  id: 'AULA-LIGADA',
  temas: ['respiracao'],
  praticaRelacionadaId: 'PRAT-001',
  nivel: 3,
};

const POR_TEMA: AulaDoAcervo[] = [
  { id: 'AULA-AVANCADA', temas: ['filosofia'], nivel: 4 },
  { id: 'AULA-BASICA', temas: ['filosofia'], nivel: 1 },
];

/** Uma prática recomendada de mentira, só para a etapa 7 ter o que ler. */
function praticaDoDia(id: string): PraticaRecomendada {
  const conteudo = CATALOGO_DE_TESTE.find((item) => item.id === id) ?? CATALOGO_DE_TESTE[0]!;
  return { conteudo: { ...conteudo, id }, scoreFinal: 80, explicacao: '' };
}

describe('aprendaHoje (MOT-15, etapa 7)', () => {
  it('APR-007: aula abandonada no meio nao avanca a trilha', () => {
    // Desde o F6.3 a `INTERROMPIDA` chega ao motor. A linha do APR-007 na
    // Matriz diz "aula anterior **concluida**": quem abriu a aula 2 e saiu aos
    // dois minutos continua na aula 2, e nao ganha a 3 no dia seguinte.
    const contexto = contextoDeTeste({
      historico: [
        {
          conteudoId: 'AULA-T2',
          dia: '2026-12-22',
          trilhaId: 'TRILHA-FIL-01',
          ordemTrilha: 2,
          evento: 'INTERROMPIDA',
        },
        {
          conteudoId: 'AULA-T1',
          dia: '2026-12-20',
          trilhaId: 'TRILHA-FIL-01',
          ordemTrilha: 1,
          evento: 'CONCLUIDA',
        },
      ],
    });

    expect(aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-T2');
  });

  it('JOR-005: continua a trilha de onde a pessoa parou', () => {
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'AULA-T2', dia: '2026-12-22', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 2 },
      ],
    });

    const escolha = aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1);

    expect(escolha?.aulaId).toBe('AULA-T3');
    expect(escolha?.regra).toBe('JOR-005');
  });

  it('JOR-005: trilha terminada não repete a última aula', () => {
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'AULA-T3', dia: '2026-12-22', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 3 },
      ],
    });

    // Sem aula seguinte na trilha, a etapa cai na regra de baixo em vez de
    // devolver de novo o que a pessoa já fez.
    const escolha = aprendaHoje(contexto, [...TRILHA, ...POR_TEMA], undefined, CONFIG_V1);

    expect(escolha?.aulaId).not.toBe('AULA-T3');
    expect(escolha?.regra).not.toBe('JOR-005');
  });

  it('APR-007: uma aula anterior concluida ja basta — a ocorrencia minima e 1', () => {
    // A aba 06 pede cinco ocorrencias em quase toda regra; nesta pede uma. E
    // progressao pedagogica, nao preferencia inferida: quem terminou a aula 1
    // nao precisa repetir o gesto cinco vezes para o app oferecer a aula 2.
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'AULA-T1', dia: '2026-12-25', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 1 },
      ],
    });

    const escolha = aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1);

    expect(escolha?.aulaId).toBe('AULA-T2');
  });

  it('APR-007: sem trilha, puxa a aula ligada à prática do dia', () => {
    const contexto = contextoDeTeste({ perfil: { objetivosSecundarios: ['filosofia'] } });

    const escolha = aprendaHoje(
      contexto,
      [AULA_DA_PRATICA, ...POR_TEMA],
      praticaDoDia('PRAT-001'),
      CONFIG_V1,
    );

    expect(escolha?.aulaId).toBe('AULA-LIGADA');
    expect(escolha?.regra).toBe('APR-007');
  });

  it('MOT-15: sem trilha e sem aula ligada, usa os temas do perfil', () => {
    const contexto = contextoDeTeste({ perfil: { objetivosSecundarios: ['filosofia'] } });

    const escolha = aprendaHoje(contexto, POR_TEMA, praticaDoDia('PRAT-999'), CONFIG_V1);

    expect(escolha?.regra).toBe('MOT-15');
    expect(['AULA-BASICA', 'AULA-AVANCADA']).toContain(escolha?.aulaId);
  });

  it('MOT-15: entre dois temas, escolhe o de menor nível', () => {
    const contexto = contextoDeTeste({ perfil: { objetivosSecundarios: ['filosofia'] } });

    const escolha = aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1);

    expect(escolha?.aulaId).toBe('AULA-BASICA');
  });

  it('MOT-15: o objetivo principal também conta como tema', () => {
    const contexto = contextoDeTeste({ perfil: { objetivoPrincipal: 'filosofia' } });

    expect(aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-BASICA');
  });

  it('acervo vazio devolve undefined', () => {
    // Foco de revisão 1: dia sem aula nenhuma no catálogo é "nada hoje", não erro.
    expect(aprendaHoje(contextoDeTeste(), [], praticaDoDia('PRAT-001'), CONFIG_V1)).toBeUndefined();
  });

  it('sem prática principal e sem trilha ainda devolve algo por tema', () => {
    const contexto = contextoDeTeste({ perfil: { objetivosSecundarios: ['filosofia'] } });

    expect(aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1)).toBeDefined();
  });

  it('pessoa sem tema nenhum e sem prática não recebe aula inventada', () => {
    const escolha = aprendaHoje(contextoDeTeste(), POR_TEMA, undefined, CONFIG_V1);

    expect(escolha).toBeUndefined();
  });

  it('a trilha do histórico que não está no acervo não trava a escolha', () => {
    // A trilha que a pessoa começou pode ter saído do ar. Isso não pode
    // deixá-la sem aula nenhuma: cai na regra de baixo.
    const contexto = contextoDeTeste({
      perfil: { objetivosSecundarios: ['filosofia'] },
      historico: [{ conteudoId: 'X', dia: '2026-12-22', trilhaId: 'TRILHA-SUMIU', ordemTrilha: 1 }],
    });

    expect(aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-BASICA');
  });

  it('o motivo não afirma causa (seção 9)', () => {
    const proibidos = /\b(reduz|melhora|cura|elimina|garante|previne|trata)\b/i;
    const contexto = contextoDeTeste({
      perfil: { objetivosSecundarios: ['filosofia'] },
      historico: [
        { conteudoId: 'AULA-T1', dia: '2026-12-22', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 1 },
      ],
    });

    const motivos = [
      aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1)?.motivo,
      aprendaHoje(contextoDeTeste(), [AULA_DA_PRATICA], praticaDoDia('PRAT-001'), CONFIG_V1)
        ?.motivo,
      aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1)?.motivo,
    ];

    expect(motivos.filter(Boolean)).toHaveLength(3);
    for (const motivo of motivos) {
      expect(motivo).not.toMatch(proibidos);
      expect(motivo?.length).toBeGreaterThan(10);
    }
  });

  it('APR-007: bonusTrilha zerado na config tira a prioridade da trilha', () => {
    // O painel (F3.11) vai deixar editar este número. Se ele não mudasse nada,
    // o professor estaria mexendo num campo decorativo. Zerado, a trilha deixa
    // de passar à frente e a escolha segue pelas regras de baixo.
    const contexto = contextoDeTeste({
      perfil: { objetivosSecundarios: ['filosofia'] },
      historico: [
        { conteudoId: 'AULA-T1', dia: '2026-12-22', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 1 },
      ],
    });
    const semBonus = { ...CONFIG_V1, aprender: { bonusTrilha: 0 } };

    expect(aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1)?.regra).toBe('JOR-005');
    expect(aprendaHoje(contexto, TRILHA, undefined, semBonus)?.regra).toBe('MOT-15');
  });

  it('duas aulas ligadas à mesma prática: vem a de menor nível', () => {
    const duas: AulaDoAcervo[] = [
      { id: 'LIGADA-AVANCADA', temas: [], praticaRelacionadaId: 'PRAT-001', nivel: 5 },
      { id: 'LIGADA-BASICA', temas: [], praticaRelacionadaId: 'PRAT-001', nivel: 1 },
    ];

    const escolha = aprendaHoje(contextoDeTeste(), duas, praticaDoDia('PRAT-001'), CONFIG_V1);

    expect(escolha?.aulaId).toBe('LIGADA-BASICA');
  });

  it('duas aulas na trilha depois da atual: vem a de ordem mais próxima', () => {
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'AULA-T1', dia: '2026-12-22', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 1 },
      ],
    });

    // Com as aulas 2 e 3 disponíveis, a 2 é a próxima — não a última da trilha.
    expect(aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-T2');
  });

  it('JOR-005: duas aulas da trilha no mesmo dia, em qualquer ordem, dão a mesma próxima', () => {
    // Achado da revisão: `historico.find` confiava que a primeira entrada era a
    // mais avançada. Dentro do mesmo dia não há ordem — a API ordena só por
    // `dia` — e invertendo as duas a etapa reoferecia a aula já assistida.
    const naOrdem = contextoDeTeste({
      historico: [
        { conteudoId: 'A', dia: '2026-12-23', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 2 },
        { conteudoId: 'B', dia: '2026-12-23', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 1 },
      ],
    });
    const aoContrario = contextoDeTeste({
      historico: [...naOrdem.historico].reverse(),
    });

    expect(aprendaHoje(naOrdem, TRILHA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-T3');
    expect(aprendaHoje(aoContrario, TRILHA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-T3');
  });

  it('JOR-005: entrada da trilha sem ordem não recomeça a trilha do zero', () => {
    // `Content.trilhaId` pode existir com `ordemTrilha` nulo no banco. Antes,
    // o `?? 0` fazia essa entrada mandar a pessoa de volta para a aula 1.
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'A', dia: '2026-12-23', trilhaId: 'TRILHA-FIL-01' },
        { conteudoId: 'B', dia: '2026-12-22', trilhaId: 'TRILHA-FIL-01', ordemTrilha: 2 },
      ],
    });

    expect(aprendaHoje(contexto, TRILHA, undefined, CONFIG_V1)?.aulaId).toBe('AULA-T3');
  });

  it('MOT-15: tema com caixa diferente ainda casa com o objetivo do perfil', () => {
    // A fonte provável de `temas` é `Course.tema`, que vem capitalizado
    // ("Filosofia"), e o objetivo do perfil é o slug ("filosofia"). Comparar
    // cru falharia justamente no único valor que coincide.
    const contexto = contextoDeTeste({ perfil: { objetivoPrincipal: 'filosofia' } });
    const maiusculo: AulaDoAcervo[] = [{ id: 'AULA-CAP', temas: ['Filosofia'], nivel: 1 }];

    expect(aprendaHoje(contexto, maiusculo, undefined, CONFIG_V1)?.aulaId).toBe('AULA-CAP');
  });

  it('mesma entrada, mesma saída', () => {
    const contexto = contextoDeTeste({ perfil: { objetivosSecundarios: ['filosofia'] } });
    const uma = aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1);
    const outra = aprendaHoje(contexto, POR_TEMA, undefined, CONFIG_V1);

    expect(uma).toEqual(outra);
  });
});
