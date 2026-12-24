import { describe, expect, it } from 'vitest';
import { APP_NAME } from './index.js';
import type {
  AcervoDoDia,
  AprendaHoje,
  AyurvedaHoje,
  CozinhaHoje,
  Jornada,
  ResultadoDia,
} from './index.js';

describe('shared', () => {
  it('exporta o nome do app', () => {
    expect(APP_NAME).toBe('LIFE');
  });
});

/**
 * Estes testes existem para o nome dos campos ficar preso por um teste, e não
 * só pelo arquivo de produção que os declara. Renomear `aulaId` para `aula`
 * passa a quebrar aqui, onde está escrito o que as etapas 7 a 9 prometem
 * devolver, e não num lugar qualquer do motor.
 */
describe('tipos do acervo (F1.14)', () => {
  const acervo: AcervoDoDia = {
    aulas: [
      {
        id: 'AULA-01',
        trilhaId: 'TRILHA-MOB-01',
        ordemTrilha: 2,
        temas: ['mobilidade'],
        praticaRelacionadaId: 'PRAT-001',
        nivel: 1,
      },
    ],
    orientacoes: [{ id: 'ORI-01', dosha: 'vata', sinais: ['AYU-002', 'AYU-003'] }],
    receitas: [
      {
        id: 'REC-01',
        alergenos: ['gluten'],
        objetivos: { sono: 4 },
        digestao: 'leve',
        doshas: ['vata'],
        horarios: ['noite'],
      },
    ],
  };

  it('a aula do acervo guarda a trilha, os temas e a prática ligada', () => {
    const aula = acervo.aulas?.[0];
    expect(aula?.trilhaId).toBe('TRILHA-MOB-01');
    expect(aula?.ordemTrilha).toBe(2);
    expect(aula?.temas).toEqual(['mobilidade']);
    expect(aula?.praticaRelacionadaId).toBe('PRAT-001');
    expect(aula?.nivel).toBe(1);
  });

  it('a orientação do acervo guarda o dosha e os IDs dos sinais AYU', () => {
    expect(acervo.orientacoes?.[0]?.dosha).toBe('vata');
    expect(acervo.orientacoes?.[0]?.sinais).toEqual(['AYU-002', 'AYU-003']);
  });

  it('a receita do acervo guarda alérgenos, objetivos, digestão, doshas e horários', () => {
    const receita = acervo.receitas?.[0];
    expect(receita?.alergenos).toEqual(['gluten']);
    expect(receita?.objetivos.sono).toBe(4);
    expect(receita?.digestao).toBe('leve');
    expect(receita?.doshas).toEqual(['vata']);
    expect(receita?.horarios).toEqual(['noite']);
  });

  it('o acervo é todo opcional: um dia sem nada no catálogo ainda é um acervo', () => {
    const vazio: AcervoDoDia = {};
    expect(vazio.aulas).toBeUndefined();
    expect(vazio.orientacoes).toBeUndefined();
    expect(vazio.receitas).toBeUndefined();
  });
});

describe('resultados das etapas 7 a 9 e da jornada', () => {
  const aprendaHoje: AprendaHoje = {
    aulaId: 'AULA-01',
    motivo: 'Continua a trilha de mobilidade da coluna.',
    regra: 'JOR-005',
  };
  const ayurvedaHoje: AyurvedaHoje = { orientacaoId: 'ORI-01', confianca: 2 };
  const cozinhaHoje: CozinhaHoje = { receitaIds: ['REC-01'], excluidasPorAlergia: 3 };
  const jornada: Jornada = {
    objetivoEstrategico: 'forca',
    sessoesPorSemana: 3,
    sessoesFeitasNaSemana: 1,
    emRecuperacao: false,
    regras: ['JOR-001', 'JOR-002'],
  };

  it('os quatro resultados chegam no ResultadoDia pelos nomes combinados', () => {
    const resultado: ResultadoDia = {
      estadoFuncional: 'disponibilidade',
      jaPraticouHoje: false,
      auditoria: {
        versaoConfig: 'v1',
        estadoFuncional: 'disponibilidade',
        modoConservador: false,
        totalNoCatalogo: 0,
        candidatosConsiderados: 0,
        exclusoes: [],
        ranking: [],
      },
      aprendaHoje,
      ayurvedaHoje,
      cozinhaHoje,
      jornada,
    };

    expect(resultado.aprendaHoje?.aulaId).toBe('AULA-01');
    expect(resultado.aprendaHoje?.regra).toBe('JOR-005');
    expect(resultado.ayurvedaHoje?.confianca).toBe(2);
    expect(resultado.cozinhaHoje?.receitaIds).toEqual(['REC-01']);
    expect(resultado.cozinhaHoje?.excluidasPorAlergia).toBe(3);
    expect(resultado.jornada?.sessoesPorSemana).toBe(3);
    expect(resultado.jornada?.regras).toEqual(['JOR-001', 'JOR-002']);
  });

  it('os quatro campos são opcionais: sem acervo, o resultado continua válido', () => {
    const semAcervo: ResultadoDia = {
      estadoFuncional: 'tensao',
      jaPraticouHoje: false,
      auditoria: {
        versaoConfig: 'v1',
        estadoFuncional: 'tensao',
        modoConservador: false,
        totalNoCatalogo: 0,
        candidatosConsiderados: 0,
        exclusoes: [],
        ranking: [],
      },
    };

    expect(semAcervo.aprendaHoje).toBeUndefined();
    expect(semAcervo.ayurvedaHoje).toBeUndefined();
    expect(semAcervo.cozinhaHoje).toBeUndefined();
    expect(semAcervo.jornada).toBeUndefined();
  });

  it('a confiança do Ayurveda é contagem de sinais, não porcentagem (AYU-001)', () => {
    // A Matriz manda "evitar precisão matemática falsa": dois sinais são 2,
    // nunca 80%. O teste prende o significado do número, não só o seu tipo.
    expect(Number.isInteger(ayurvedaHoje.confianca)).toBe(true);
    expect(ayurvedaHoje.confianca).toBeLessThanOrEqual(10);
  });
});
