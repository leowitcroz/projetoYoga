import { describe, expect, it } from 'vitest';
import { DICAS_DE_TESTE, ORIENTACOES_DE_TESTE } from './conteudo-de-teste.js';

const DOSHAS = ['vata', 'pitta', 'kapha', 'geral'];

/**
 * A seção 9 do plano vale para todo texto do app, e é aqui que ela escapa mais
 * fácil: escrevendo sobre Ayurveda, a frase que promete resultado sai sozinha.
 * Estes testes são a rede.
 */
describe('conteúdo do Ayurveda hoje (AYV-03)', () => {
  const textos = [
    ...ORIENTACOES_DE_TESTE.flatMap((item) => [
      item.titulo,
      item.resumo,
      item.tradicao,
      item.fisiologia ?? '',
      ...item.acoes,
    ]),
    ...DICAS_DE_TESTE.map((item) => item.texto),
  ];

  it('nada promete resultado (seção 9 do plano)', () => {
    // Os verbos que mais escapam ao escrever rápido: "reduz o estresse",
    // "melhora o sono", "cura", "previne".
    const proibidos = /\b(reduz|melhora|cura|elimina|garante|previne|trata)\b/i;

    for (const texto of textos) {
      expect(texto, `promete resultado: "${texto}"`).not.toMatch(proibidos);
    }
  });

  it('nenhuma porcentagem, nenhuma precisão numérica falsa (AYV-01)', () => {
    for (const texto of textos) {
      expect(texto, `tem porcentagem: "${texto}"`).not.toMatch(/\d\s*%/);
    }
  });

  it('a leitura ayurvédica vem identificada como tal', () => {
    // Num campo de fisiologia que falasse em doṣa, as duas coisas chegariam
    // ao aluno com o mesmo peso — é o que o AYV-03 manda separar.
    for (const orientacao of ORIENTACOES_DE_TESTE) {
      if (!orientacao.fisiologia) continue;
      expect(
        orientacao.fisiologia,
        `fisiologia fala de doṣa: ${orientacao.id}`,
      ).not.toMatch(/doṣa|dosha|vāta|vata|pitta|kapha|ayurv/i);
    }
  });

  it('toda orientação tem leitura tradicional e de 2 a 4 ações', () => {
    for (const orientacao of ORIENTACOES_DE_TESTE) {
      expect(orientacao.tradicao.length, orientacao.id).toBeGreaterThan(80);
      expect(orientacao.resumo.length, orientacao.id).toBeGreaterThan(30);
      expect(orientacao.acoes.length, orientacao.id).toBeGreaterThanOrEqual(2);
      expect(orientacao.acoes.length, orientacao.id).toBeLessThanOrEqual(4);
    }
  });

  it('os quatro doshas têm conteúdo suficiente para não repetir rápido', () => {
    // Quem tem perfil vê o próprio dosha somado ao geral; quem não tem, só o
    // geral. É este último que decide o pior caso.
    for (const dosha of DOSHAS) {
      const orientacoes = ORIENTACOES_DE_TESTE.filter((item) => item.dosha === dosha);
      const dicas = DICAS_DE_TESTE.filter((item) => item.dosha === dosha);
      expect(orientacoes.length, `poucas orientações de ${dosha}`).toBeGreaterThanOrEqual(4);
      expect(dicas.length, `poucas dicas de ${dosha}`).toBeGreaterThanOrEqual(6);
    }
  });

  it('nenhum id repetido e nenhum dosha fora da lista', () => {
    const ids = [...ORIENTACOES_DE_TESTE, ...DICAS_DE_TESTE].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const item of [...ORIENTACOES_DE_TESTE, ...DICAS_DE_TESTE]) {
      expect(DOSHAS, `dosha desconhecido em ${item.id}`).toContain(item.dosha);
    }
  });
});
