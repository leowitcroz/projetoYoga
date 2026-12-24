import { describe, expect, it } from 'vitest';
import type { Candidato, Modalidade } from '@life/shared';
import { descobertaDoDia } from './descoberta.js';
import { recomendarDia } from './recomendar.js';
import { CATALOGO_DE_TESTE } from './catalogo-de-teste.js';
import { contextoDeTeste } from './contexto-de-teste.js';

/**
 * "Explore algo novo" (HOME-06).
 *
 * A `fatiaDeDescoberta` dos modificadores empurra o score de quem a pessoa
 * nunca praticou, mas isso se dissolve no ranking: nada na resposta dizia
 * "esta aqui é a de descobrir". Esta etapa separa esse item, para a Home
 * poder mostrá-lo com o aviso educativo do SEG-R02.
 */
function candidato(id: string, modalidade: Modalidade, scoreFinal = 50): Candidato {
  return {
    conteudo: {
      id,
      titulo: `Prática ${id}`,
      tipo: 'pratica',
      modalidade,
      duracaoMin: 20,
      nivelTecnico: 1,
      demandaFisica: 1,
      area: 'asanas',
      objetivos: {},
      caracteristicas: {
        intensidade: 1,
        mobilidade: 1,
        respiracaoCalma: 1,
        yogaNidra: 1,
        relaxamento: 1,
        ativacao: 1,
      },
      aprovado: true,
    },
    statusSeguranca: 'livre',
    criterios: {} as Candidato['criterios'],
    scoreBase: scoreFinal,
    modificadores: [],
    scoreFinal,
  };
}

const semente = 'pessoa-1:2026-09-28';

describe('descobertaDoDia', () => {
  it('HOME-06: escolhe uma prática de modalidade diferente da principal e da alternativa', () => {
    const principal = candidato('A', 'hatha', 90);
    const alternativa = candidato('B', 'nidra', 80);
    const candidatos = [principal, alternativa, candidato('C', 'pranayama', 40)];

    const escolhida = descobertaDoDia(candidatos, [principal, alternativa], semente);

    expect(escolhida?.conteudo.id).toBe('C');
  });

  it('HOME-06: não escolhe nada quando só há a principal e a alternativa', () => {
    const principal = candidato('A', 'hatha', 90);
    const alternativa = candidato('B', 'nidra', 80);

    expect(
      descobertaDoDia([principal, alternativa], [principal, alternativa], semente),
    ).toBeUndefined();
  });

  it('HOME-06: não escolhe nada quando todo o resto repete uma modalidade já mostrada', () => {
    // Oferecer "algo novo" que é da mesma natureza do que já está na tela não
    // é descoberta nenhuma.
    const principal = candidato('A', 'hatha', 90);
    const candidatos = [principal, candidato('B', 'hatha', 50), candidato('C', 'hatha', 40)];

    expect(descobertaDoDia(candidatos, [principal], semente)).toBeUndefined();
  });

  it('HOME-06: é determinística para a mesma pessoa no mesmo dia', () => {
    const principal = candidato('A', 'hatha', 90);
    const candidatos = [
      principal,
      candidato('B', 'pranayama', 50),
      candidato('C', 'meditacao', 49),
      candidato('D', 'yin', 48),
    ];

    const primeira = descobertaDoDia(candidatos, [principal], semente);
    const segunda = descobertaDoDia(candidatos, [principal], semente);

    // Prática que troca enquanto se olha a tela parece defeito — é a mesma
    // razão pela qual o sorteio do Ayurveda é preso ao par pessoa + dia.
    expect(primeira?.conteudo.id).toBe(segunda?.conteudo.id);
  });

  it('HOME-06: pessoas diferentes no mesmo dia não recebem sempre a mesma', () => {
    const principal = candidato('A', 'hatha', 90);
    const candidatos = [
      principal,
      candidato('B', 'pranayama', 50),
      candidato('C', 'meditacao', 49),
      candidato('D', 'yin', 48),
      candidato('E', 'nidra', 47),
    ];

    const escolhidas = new Set(
      ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].map(
        (quem) => descobertaDoDia(candidatos, [principal], `${quem}:2026-09-28`)?.conteudo.id,
      ),
    );

    expect(escolhidas.size).toBeGreaterThan(1);
  });

  it('HOME-06: não oferece o que a segurança marcou para bloquear', () => {
    // A descoberta sai das candidatas que já passaram pela etapa 1; ainda
    // assim, nada que exija adaptação entra como sugestão de explorar.
    const principal = candidato('A', 'hatha', 90);
    const arriscada = { ...candidato('B', 'pranayama', 50), statusSeguranca: 'adaptar' as const };

    expect(descobertaDoDia([principal, arriscada], [principal], semente)).toBeUndefined();
  });
});

/**
 * CTX-004 — a Home muda depois que a pessoa pratica (HOME-05).
 *
 * O motor já penalizava a prática repetida: `maisRecente <= 1` pega tanto
 * ontem quanto hoje. O que faltava era o resultado **dizer** que a pessoa já
 * praticou, para a tela poder mudar o destaque, e o motivo não mentir sobre
 * quando foi.
 */
/** Uma pessoa que concluiu a primeira prática do catálogo no dia dado. */
function contextoComHistorico(dia: string) {
  return contextoDeTeste({
    historico: [{ conteudoId: CATALOGO_DE_TESTE[0]!.id, dia }],
  });
}

describe('CTX-004: já praticou hoje', () => {
  it('o resultado diz que a pessoa já praticou hoje', () => {
    const contexto = contextoComHistorico('2026-09-28');

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, {
      agora: new Date('2026-09-28T18:00:00'),
    });

    expect(resultado.jaPraticouHoje).toBe(true);
  });

  it('sem prática hoje, o resultado não diz que praticou', () => {
    const contexto = contextoComHistorico('2026-09-27');

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, {
      agora: new Date('2026-09-28T18:00:00'),
    });

    expect(resultado.jaPraticouHoje).toBe(false);
  });

  it('o dia é o do aparelho, e não o do relógio do servidor', () => {
    // O histórico grava o dia no fuso de quem pratica (CHK-02). Se o motor
    // derivar "hoje" do próprio relógio, uma API em UTC passa a chamar de
    // ontem o que um aluno em BRT fez às 21h — e o HOME-05 desliga sozinho
    // toda noite.
    const contexto = contextoComHistorico('2026-09-28');

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, {
      // Mesmo instante: 21h40 de 28/09 em BRT é 00h40 de 29/09 em UTC.
      agora: new Date('2026-09-29T00:40:00'),
      dia: '2026-09-28',
    });

    expect(resultado.jaPraticouHoje).toBe(true);

    const motivos = resultado.auditoria.ranking
      .flatMap((item) => item.modificadores)
      .filter((item) => item.regra.startsWith('MOD-repeticao'))
      .map((item) => item.motivo);

    expect(motivos.filter((motivo) => motivo.includes('ontem'))).toEqual([]);
  });

  it('o motivo da repetição não diz "ontem" para o que foi feito hoje', () => {
    // Quem praticou de manhã e abre a Home à tarde lia "Você praticou isto
    // ontem" — a seção 9 não aceita um texto que o app sabe ser falso.
    const contexto = contextoComHistorico('2026-09-28');

    const resultado = recomendarDia(contexto, CATALOGO_DE_TESTE, {
      agora: new Date('2026-09-28T18:00:00'),
    });

    const motivos = resultado.auditoria.ranking
      .flatMap((item) => item.modificadores)
      .filter((item) => item.regra.startsWith('MOD-repeticao'))
      .map((item) => item.motivo);

    expect(motivos.some((motivo) => motivo.includes('hoje'))).toBe(true);
    expect(motivos.filter((motivo) => motivo.includes('ontem'))).toEqual([]);
  });
});
