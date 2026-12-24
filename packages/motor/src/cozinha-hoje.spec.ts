import { describe, expect, it } from 'vitest';
import type { ReceitaDoAcervo } from '@life/shared';
import { cozinhaHoje, normalizarAlergeno } from './cozinha-hoje.js';
import { CONFIG_V1 } from './configuracao.js';
import { contextoDeTeste } from './contexto-de-teste.js';

const MANHA = new Date('2026-12-23T08:00:00');
const NOITE = new Date('2026-12-23T21:00:00');

function receita(ajustes: Partial<ReceitaDoAcervo> & { id: string }): ReceitaDoAcervo {
  return {
    alergenos: [],
    objetivos: {},
    digestao: 'media',
    doshas: [],
    horarios: [],
    ...ajustes,
  };
}

describe('normalizarAlergeno', () => {
  it('tira acento, caixa e espaço das pontas', () => {
    expect(normalizarAlergeno('  Glúten ')).toBe('gluten');
    expect(normalizarAlergeno('LACTOSE')).toBe('lactose');
    expect(normalizarAlergeno('Amêndoa')).toBe('amendoa');
    expect(normalizarAlergeno('Açúcar')).toBe('acucar');
  });

  it('texto já normalizado não muda', () => {
    expect(normalizarAlergeno('gluten')).toBe('gluten');
  });

  it('string vazia continua vazia, não vira undefined', () => {
    expect(normalizarAlergeno('')).toBe('');
  });
});

describe('cozinhaHoje (MOT-17, etapa 9)', () => {
  it('MOT-17: receita com alérgeno do perfil nunca aparece', () => {
    const contexto = contextoDeTeste({ saude: { alergias: ['gluten'] } });
    const receitas = [receita({ id: 'COM', alergenos: ['gluten'] }), receita({ id: 'SEM' })];

    const escolha = cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA);

    expect(escolha.receitaIds).toEqual(['SEM']);
  });

  it('MOT-17: "Glúten" no perfil remove receita marcada "gluten"', () => {
    // Foco de revisão 2: a comparação ingênua deixaria passar, e alergia é o
    // único filtro desta etapa que machuca de verdade quando falha.
    const contexto = contextoDeTeste({ saude: { alergias: ['Glúten'] } });
    const receitas = [receita({ id: 'COM', alergenos: ['gluten'] })];

    const escolha = cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA);

    expect(escolha.receitaIds).toEqual([]);
    expect(escolha.excluidasPorAlergia).toBe(1);
  });

  it('MOT-17: o acento do lado da receita também é tratado', () => {
    const contexto = contextoDeTeste({ saude: { alergias: ['amendoa'] } });
    const receitas = [receita({ id: 'COM', alergenos: ['Amêndoa'] })];

    expect(cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA).receitaIds).toEqual([]);
  });

  it('MOT-17: alergia remove antes de pontuar, não penaliza', () => {
    // A receita perfeita para o dia, com um alérgeno: sai mesmo assim.
    const contexto = contextoDeTeste({
      perfil: { objetivoPrincipal: 'sono' },
      saude: { alergias: ['lactose'] },
      checkin: { digestao: 'pesada' },
    });
    const receitas = [
      receita({ id: 'PERFEITA', alergenos: ['lactose'], objetivos: { sono: 5 }, digestao: 'leve' }),
      receita({ id: 'QUALQUER' }),
    ];

    const escolha = cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA);

    expect(escolha.receitaIds).not.toContain('PERFEITA');
    expect(escolha.receitaIds).toEqual(['QUALQUER']);
  });

  it('MOT-17: ranking respeita o objetivo principal', () => {
    const contexto = contextoDeTeste({ perfil: { objetivoPrincipal: 'sono' } });
    const receitas = [
      receita({ id: 'NADA-A-VER', objetivos: { forca: 5 } }),
      receita({ id: 'PARA-O-SONO', objetivos: { sono: 5 } }),
    ];

    expect(cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA).receitaIds[0]).toBe('PARA-O-SONO');
  });

  it('MOT-17: digestão pesada no check-in favorece receita leve', () => {
    const contexto = contextoDeTeste({ checkin: { digestao: 'pesada' } });
    const receitas = [
      receita({ id: 'PESADA', digestao: 'pesada' }),
      receita({ id: 'LEVE', digestao: 'leve' }),
    ];

    expect(cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA).receitaIds[0]).toBe('LEVE');
  });

  it('MOT-17: digestão leve no check-in não exige receita leve', () => {
    const contexto = contextoDeTeste({ checkin: { digestao: 'leve' } });
    const receitas = [
      receita({ id: 'PESADA', digestao: 'pesada' }),
      receita({ id: 'LEVE', digestao: 'leve' }),
    ];

    const escolha = cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA);

    expect(escolha.receitaIds).toHaveLength(2);
  });

  it('MOT-17: receita do horário atual sobe no ranking', () => {
    const receitas = [
      receita({ id: 'DA-NOITE', horarios: ['noite'] }),
      receita({ id: 'DA-MANHA', horarios: ['manha'] }),
    ];

    expect(cozinhaHoje(contextoDeTeste(), receitas, CONFIG_V1, MANHA).receitaIds[0]).toBe(
      'DA-MANHA',
    );
    expect(cozinhaHoje(contextoDeTeste(), receitas, CONFIG_V1, NOITE).receitaIds[0]).toBe(
      'DA-NOITE',
    );
  });

  it('MOT-17: receita sem horário serve a qualquer hora', () => {
    const receitas = [
      receita({ id: 'SO-DE-NOITE', horarios: ['noite'] }),
      receita({ id: 'SEMPRE' }),
    ];

    const deManha = cozinhaHoje(contextoDeTeste(), receitas, CONFIG_V1, MANHA);

    expect(deManha.receitaIds[0]).toBe('SEMPRE');
    // Serve a qualquer hora não quer dizer "some nas outras": continua na lista.
    expect(deManha.receitaIds).toContain('SO-DE-NOITE');
  });

  it('MOT-17: a leitura ayurvédica do dia pesa no ranking', () => {
    const contexto = contextoDeTeste({ checkin: { corpo: 'cansado', digestao: 'pesada' } });
    const receitas = [
      receita({ id: 'DE-VATA', doshas: ['vata'] }),
      receita({ id: 'DE-KAPHA', doshas: ['kapha'] }),
    ];

    expect(cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA).receitaIds[0]).toBe('DE-KAPHA');
  });

  it('conta quantas saíram por alergia', () => {
    const contexto = contextoDeTeste({ saude: { alergias: ['gluten', 'lactose'] } });
    const receitas = [
      receita({ id: 'A', alergenos: ['gluten'] }),
      receita({ id: 'B', alergenos: ['lactose'] }),
      receita({ id: 'C', alergenos: ['gluten', 'lactose'] }),
      receita({ id: 'D' }),
    ];

    const escolha = cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA);

    expect(escolha.excluidasPorAlergia).toBe(3);
    expect(escolha.receitaIds).toEqual(['D']);
  });

  it('a contagem não revela quais receitas saíram', () => {
    // Devolver os ids diria quais alimentos a pessoa não pode comer: dado de
    // saúde saindo do motor sem ninguém precisar dele.
    const contexto = contextoDeTeste({ saude: { alergias: ['gluten'] } });
    const escolha = cozinhaHoje(
      contexto,
      [receita({ id: 'A', alergenos: ['gluten'] })],
      CONFIG_V1,
      MANHA,
    );

    expect(typeof escolha.excluidasPorAlergia).toBe('number');
    expect(JSON.stringify(escolha)).not.toContain('gluten');
  });

  it('acervo vazio devolve lista vazia, não erro', () => {
    // Foco de revisão 1.
    const escolha = cozinhaHoje(contextoDeTeste(), [], CONFIG_V1, MANHA);

    expect(escolha.receitaIds).toEqual([]);
    expect(escolha.excluidasPorAlergia).toBe(0);
  });

  it('perfil sem alergia nenhuma não remove nada', () => {
    const receitas = [receita({ id: 'A', alergenos: ['gluten'] }), receita({ id: 'B' })];

    const escolha = cozinhaHoje(contextoDeTeste(), receitas, CONFIG_V1, MANHA);

    expect(escolha.receitaIds).toHaveLength(2);
    expect(escolha.excluidasPorAlergia).toBe(0);
  });

  it('empate é desempatado pelo id, não pela ordem do acervo', () => {
    const naOrdem = [receita({ id: 'ZZZ' }), receita({ id: 'AAA' })];
    const aoContrario = [receita({ id: 'AAA' }), receita({ id: 'ZZZ' })];

    expect(cozinhaHoje(contextoDeTeste(), naOrdem, CONFIG_V1, MANHA).receitaIds).toEqual(
      cozinhaHoje(contextoDeTeste(), aoContrario, CONFIG_V1, MANHA).receitaIds,
    );
  });

  it('receita com dosha não ganha nem perde quando não há leitura ayurvédica', () => {
    // Nem sinal no check-in, nem constituição no perfil: a nota de Ayurveda é
    // zero para todo mundo, e o desempate cai no id.
    const receitas = [
      receita({ id: 'B', doshas: ['vata'] }),
      receita({ id: 'A', doshas: ['kapha'] }),
    ];

    expect(cozinhaHoje(contextoDeTeste(), receitas, CONFIG_V1, MANHA).receitaIds).toEqual([
      'A',
      'B',
    ]);
  });

  it('sem sinal no check-in, a constituição do perfil ainda ordena as receitas', () => {
    // Aqui a constituição pode servir sozinha: o resultado é a ordem de uma
    // lista, não uma afirmação sobre o dosha da pessoa — ao contrário da etapa 8.
    const contexto = contextoDeTeste({ perfil: { constituicao: 'vata' } });
    const receitas = [
      receita({ id: 'DE-KAPHA', doshas: ['kapha'] }),
      receita({ id: 'DE-VATA', doshas: ['vata'] }),
    ];

    expect(cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA).receitaIds[0]).toBe('DE-VATA');
  });

  it('mesma entrada, mesma saída', () => {
    const contexto = contextoDeTeste({ perfil: { objetivoPrincipal: 'sono' } });
    const receitas = [receita({ id: 'A', objetivos: { sono: 3 } }), receita({ id: 'B' })];

    expect(cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA)).toEqual(
      cozinhaHoje(contexto, receitas, CONFIG_V1, MANHA),
    );
  });
});
