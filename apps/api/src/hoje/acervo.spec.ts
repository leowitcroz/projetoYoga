import { describe, expect, it } from 'vitest';
import { traduzirAcervo, type LinhasDoAcervo } from './acervo.js';

/**
 * O acervo que o `/hoje` entrega ao motor (etapas 7, 8 e 9 da aba 08).
 *
 * A tradução mora longe do Prisma de propósito: o que tem casos de borda aqui
 * é o mapeamento entre o banco e o contrato do motor, e isso se exercita com
 * linhas de mentira melhor do que subindo uma aplicação inteira.
 */
function linhas(parcial: Partial<LinhasDoAcervo> = {}): LinhasDoAcervo {
  return {
    aulas: [],
    orientacoes: [],
    receitas: [],
    ...parcial,
  };
}

const aula = {
  id: 'AULA-1',
  curso: { tema: 'Filosofia', nivel: 2 },
};

const orientacao = { id: 'AYU-001', dosha: 'vata' };

const receita = {
  id: 'REC-001',
  alergenos: ['Glúten', 'Leite'],
  objetivos: [{ objetivo: { slug: 'digestao' } }, { objetivo: { slug: 'sono' } }],
};

describe('traduzirAcervo', () => {
  it('traduz aula, orientação e receita para o formato do acervo', () => {
    const acervo = traduzirAcervo(
      linhas({ aulas: [aula], orientacoes: [orientacao], receitas: [receita] }),
    );

    expect(acervo.aulas).toEqual([{ id: 'AULA-1', temas: ['Filosofia'], nivel: 2 }]);
    expect(acervo.orientacoes).toEqual([{ id: 'AYU-001', dosha: 'vata', sinais: [] }]);
    expect(acervo.receitas?.[0]).toMatchObject({
      id: 'REC-001',
      doshas: [],
      horarios: [],
    });
  });

  it('devolve as três seções mesmo quando o catálogo não tem nada', () => {
    // Lista vazia, não `undefined`: quem chama precisa poder perguntar
    // `acervo.receitas.length` sem checar antes se a chave existe.
    const acervo = traduzirAcervo(linhas());

    expect(acervo).toEqual({ aulas: [], orientacoes: [], receitas: [] });
  });

  it('normaliza os alérgenos como o motor espera: minúsculas e sem acento', () => {
    // O motor compara com `normalizarAlergeno`; "Glúten" do painel contra
    // "gluten" do perfil precisa casar, senão o filtro que não negocia (COZ-01)
    // deixa passar uma receita que a pessoa não pode comer.
    const acervo = traduzirAcervo(linhas({ receitas: [receita] }));

    expect(acervo.receitas?.[0]?.alergenos).toEqual(['gluten', 'leite']);
  });

  it('traduz os objetivos da receita para o mapa que a etapa 9 pontua', () => {
    const acervo = traduzirAcervo(linhas({ receitas: [receita] }));

    // Sem peso por objetivo no banco, cada objetivo ligado vale o máximo: a
    // ligação existe porque alguém a declarou no painel.
    expect(acervo.receitas?.[0]?.objetivos).toEqual({ digestao: 5, sono: 5 });
  });

  it('a aula sem curso não quebra a tradução', () => {
    const acervo = traduzirAcervo(linhas({ aulas: [{ id: 'AULA-2', curso: null }] }));

    expect(acervo.aulas).toEqual([{ id: 'AULA-2', temas: [], nivel: 1 }]);
  });
});
