import { describe, expect, it } from 'vitest';
import type { PraticaRealizada } from '@life/shared';
import { planejarJornada } from './jornada.js';
import { CONFIG_V1 } from './configuracao.js';
import { contextoDeTeste } from './contexto-de-teste.js';

const HOJE = new Date('2026-12-23T10:00:00');

/** Dias contados para trás a partir de 23/12/2026. */
function diasAtras(quantos: number): string {
  const data = new Date(HOJE);
  data.setDate(data.getDate() - quantos);
  return data.toISOString().slice(0, 10);
}

function sessoes(...quantosDiasAtras: number[]): PraticaRealizada[] {
  return quantosDiasAtras.map((dias, i) => ({ conteudoId: `PRAT-${i}`, dia: diasAtras(dias) }));
}

describe('planejarJornada — só conclusão conta (F6.3)', () => {
  it('JOR-005: aula abandonada não marca trilha em andamento', () => {
    const contexto = contextoDeTeste({
      historico: [
        {
          conteudoId: 'AULA-1',
          dia: diasAtras(2),
          trilhaId: 'TRILHA-FIL-01',
          ordemTrilha: 1,
          evento: 'INTERROMPIDA',
        },
      ],
    });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).regras).not.toContain('JOR-005');
  });

  it('JOR-002: quem só começou e largou mantém a meta que pediu', () => {
    // A meta se ancora no histórico, e o histórico dessa pessoa é vazio: ela
    // não praticou nenhuma vez. Contar as interrupções como "tem histórico
    // recente" derrubava a meta dela de 4 para 1 — um rebaixamento por ter
    // tentado.
    const contexto = contextoDeTeste({
      perfil: { frequenciaDesejada: 4 },
      historico: [
        { conteudoId: 'PRAT-001', dia: diasAtras(2), evento: 'INTERROMPIDA' },
        { conteudoId: 'PRAT-002', dia: diasAtras(5), evento: 'INTERROMPIDA' },
      ],
    });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).sessoesPorSemana).toBe(4);
  });
});

describe('planejarJornada (MOT-19)', () => {
  it('JOR-001: o objetivo estratégico não muda com o check-in do dia', () => {
    const ruim = contextoDeTeste({
      perfil: { objetivoPrincipal: 'forca' },
      checkin: { sono: 'ruim', energia: 'baixa', corpo: 'cansado' },
    });

    const plano = planejarJornada(ruim, CONFIG_V1, HOJE);

    // "Estado diário pode adaptar, não apagar": o dia ruim liga a recuperação,
    // e o objetivo continua força.
    expect(plano.objetivoEstrategico).toBe('forca');
    expect(plano.emRecuperacao).toBe(true);
    expect(plano.regras).toContain('JOR-001');
  });

  it('JOR-001: pessoa sem objetivo declarado não ganha um inventado', () => {
    const plano = planejarJornada(contextoDeTeste(), CONFIG_V1, HOJE);

    expect(plano.objetivoEstrategico).toBeUndefined();
    expect(plano.regras).not.toContain('JOR-001');
  });

  it('JOR-002: sem frequência declarada usa o padrão da config', () => {
    const plano = planejarJornada(contextoDeTeste(), CONFIG_V1, HOJE);

    expect(plano.sessoesPorSemana).toBe(3);
    expect(plano.regras).toContain('JOR-002');
  });

  it('JOR-002: a frequência declarada no perfil vence o padrão', () => {
    const contexto = contextoDeTeste({ perfil: { frequenciaDesejada: 5 } });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).sessoesPorSemana).toBe(5);
  });

  it('JOR-002: histórico vazio não quebra o cálculo', () => {
    // Foco de revisão 4: dividir por zero semanas é o jeito óbvio de quebrar.
    const plano = planejarJornada(contextoDeTeste({ historico: [] }), CONFIG_V1, HOJE);

    expect(plano.sessoesPorSemana).toBe(3);
    expect(plano.sessoesFeitasNaSemana).toBe(0);
  });

  it('JOR-002: uma semana só de histórico não quebra o cálculo', () => {
    const contexto = contextoDeTeste({ historico: sessoes(1, 3) });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.sessoesPorSemana).toBeGreaterThan(0);
    expect(plano.sessoesFeitasNaSemana).toBe(2);
  });

  it('JOR-002: a meta não passa do que o histórico sustenta, mais um', () => {
    // "Planejar número realista de sessões": quem faz 1 por semana há um mês
    // não recebe meta de 5. Sobe de um em um.
    const contexto = contextoDeTeste({
      perfil: { frequenciaDesejada: 5 },
      historico: sessoes(2, 9, 16, 23),
    });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).sessoesPorSemana).toBe(2);
  });

  it('JOR-002: quem já faz muito não tem a meta cortada', () => {
    const contexto = contextoDeTeste({
      perfil: { frequenciaDesejada: 3 },
      historico: sessoes(1, 2, 3, 4, 5),
    });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).sessoesPorSemana).toBe(3);
  });

  it('JOR-002: nunca devolve sessões negativas nem zero', () => {
    // "Sem punição por falha": quem sumiu por um mês não recebe meta 0, que
    // seria dizer "desista".
    const contexto = contextoDeTeste({ historico: sessoes(40) });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.sessoesPorSemana).toBeGreaterThanOrEqual(1);
  });

  it('JOR-002: a semana contada é a dos últimos sete dias', () => {
    const contexto = contextoDeTeste({ historico: sessoes(0, 6, 7, 30) });

    // 0 e 6 contam; 7 e 30 já saíram da janela.
    expect(planejarJornada(contexto, CONFIG_V1, HOJE).sessoesFeitasNaSemana).toBe(2);
  });

  it('JOR-004: sono ruim liga a recuperação', () => {
    const contexto = contextoDeTeste({ checkin: { sono: 'ruim' } });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.emRecuperacao).toBe(true);
    expect(plano.regras).toContain('JOR-004');
  });

  it('JOR-004: energia baixa liga a recuperação', () => {
    expect(
      planejarJornada(contextoDeTeste({ checkin: { energia: 'baixa' } }), CONFIG_V1, HOJE)
        .emRecuperacao,
    ).toBe(true);
  });

  it('JOR-004: dor presente liga a recuperação', () => {
    expect(
      planejarJornada(contextoDeTeste({ checkin: { dor: 'leve' } }), CONFIG_V1, HOJE).emRecuperacao,
    ).toBe(true);
  });

  it('JOR-004: dia bom não liga a recuperação', () => {
    const plano = planejarJornada(contextoDeTeste(), CONFIG_V1, HOJE);

    expect(plano.emRecuperacao).toBe(false);
    expect(plano.regras).not.toContain('JOR-004');
  });

  it('JOR-005: a trilha em andamento entra nas regras', () => {
    const contexto = contextoDeTeste({
      historico: [{ conteudoId: 'A', dia: diasAtras(2), trilhaId: 'TRILHA-01', ordemTrilha: 1 }],
    });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).regras).toContain('JOR-005');
  });

  it('JOR-005: sem trilha no histórico, a regra não entra', () => {
    const contexto = contextoDeTeste({ historico: sessoes(2) });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).regras).not.toContain('JOR-005');
  });

  it('JOR-006: a fatia de descoberta entra nas regras quando há histórico', () => {
    const contexto = contextoDeTeste({ historico: sessoes(2) });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).regras).toContain('JOR-006');
  });

  it('JOR-006: sem histórico não há do que diversificar', () => {
    expect(planejarJornada(contextoDeTeste(), CONFIG_V1, HOJE).regras).not.toContain('JOR-006');
  });

  it('JOR-006: fatia zerada na config tira a regra', () => {
    const contexto = contextoDeTeste({ historico: sessoes(2) });
    const semDescoberta = {
      ...CONFIG_V1,
      modificadores: { ...CONFIG_V1.modificadores, fatiaDeDescoberta: 0 },
    };

    expect(planejarJornada(contexto, semDescoberta, HOJE).regras).not.toContain('JOR-006');
  });

  it('JOR-003 não entra: depende do feedback pós-prática (PRA-05, F4.13)', () => {
    const contexto = contextoDeTeste({
      perfil: { objetivoPrincipal: 'forca' },
      historico: sessoes(1, 2, 3),
    });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).regras).not.toContain('JOR-003');
  });

  it('as regras aplicadas entram na lista com o ID da Matriz', () => {
    const contexto = contextoDeTeste({
      perfil: { objetivoPrincipal: 'sono' },
      checkin: { sono: 'ruim' },
      historico: [{ conteudoId: 'A', dia: diasAtras(1), trilhaId: 'T', ordemTrilha: 1 }],
    });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.regras).toEqual(['JOR-001', 'JOR-002', 'JOR-004', 'JOR-005', 'JOR-006']);
  });

  it('nenhum texto sai daqui: a jornada é só números e ids', () => {
    // "Sem punição por falha" é mais fácil de garantir não havendo frase
    // nenhuma para cobrar: quem escreve o texto é a tela, com a seção 9.
    const contexto = contextoDeTeste({ historico: sessoes(40) });
    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    for (const valor of Object.values(plano)) {
      if (typeof valor === 'string') expect(valor).toMatch(/^[a-z-]+$/);
    }
  });

  it('JOR-002: uma sessão velha não derruba a meta de quem pratica todo dia', () => {
    // Achado da revisão: `hoje.service` traz as 30 últimas sessões sem recorte
    // de data, então uma sessão de um ano atrás achatava a média e a tela
    // mostrava "7 de 1" — exatamente a punição por falha que a regra proíbe.
    const contexto = contextoDeTeste({
      perfil: { frequenciaDesejada: 5 },
      historico: [...sessoes(0, 1, 2, 3, 4, 5, 6), ...sessoes(368)],
    });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.sessoesFeitasNaSemana).toBe(7);
    expect(plano.sessoesPorSemana).toBe(5);
  });

  it('JOR-002: um buraco antigo no histórico não desconta da meta de hoje', () => {
    // Três sessões nesta semana e uma de três meses atrás: a antiga está fora
    // da janela e não entra no divisor.
    const contexto = contextoDeTeste({ historico: sessoes(0, 1, 2, 90) });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.sessoesFeitasNaSemana).toBe(3);
    expect(plano.sessoesPorSemana).toBe(3);
  });

  it('JOR-002: quem supera a própria meta não recebe uma meta maior', () => {
    // Mover a trave depois do gol seria a punição por falha ao contrário.
    const contexto = contextoDeTeste({
      perfil: { frequenciaDesejada: 2 },
      historico: sessoes(0, 1, 2, 3, 4, 5, 6),
    });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.sessoesFeitasNaSemana).toBe(7);
    expect(plano.sessoesPorSemana).toBe(2);
  });

  it('JOR-002: data inválida no histórico não vira NaN na meta', () => {
    // O DTO valida /^\d{4}-\d{2}-\d{2}$/, que aceita 2026-13-45. `Date.parse`
    // devolve NaN e `Math.max(1, NaN)` também é NaN — o piso não protegia, e a
    // resposta saía com `sessoesPorSemana: null` no JSON.
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'A', dia: '2026-13-45' },
        { conteudoId: 'B', dia: diasAtras(1) },
      ],
    });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(Number.isFinite(plano.sessoesPorSemana)).toBe(true);
    expect(Number.isFinite(plano.sessoesFeitasNaSemana)).toBe(true);
    expect(plano.sessoesPorSemana).toBeGreaterThanOrEqual(1);
  });

  it('JOR-002: histórico só com data inválida não quebra nada', () => {
    const contexto = contextoDeTeste({ historico: [{ conteudoId: 'A', dia: 'ontem' }] });

    const plano = planejarJornada(contexto, CONFIG_V1, HOJE);

    expect(plano.sessoesPorSemana).toBe(3);
    expect(plano.sessoesFeitasNaSemana).toBe(0);
  });

  it('JOR-002: sessão com data no futuro não conta como desta semana', () => {
    // Quem informa o dia é o cliente, e relógio adiantado existe.
    const contexto = contextoDeTeste({ historico: sessoes(-3) });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE).sessoesFeitasNaSemana).toBe(0);
  });

  it('mesma entrada, mesma saída', () => {
    const contexto = contextoDeTeste({ historico: sessoes(1, 5) });

    expect(planejarJornada(contexto, CONFIG_V1, HOJE)).toEqual(
      planejarJornada(contexto, CONFIG_V1, HOJE),
    );
  });

  it('JOR-002: pratica interrompida nao conta como sessao da semana', () => {
    // O historico passou a trazer interrupcoes na Fase 6, porque o APR-002
    // precisa delas. Aqui elas nao podem contar: quem parou aos tres minutos
    // nao fez a sessao, e a meta subiria sozinha para quem mais desiste.
    const contexto = contextoDeTeste({
      historico: [
        { conteudoId: 'a', dia: '2026-12-25', evento: 'CONCLUIDA' },
        { conteudoId: 'b', dia: '2026-12-24', evento: 'CONCLUIDA' },
        { conteudoId: 'c', dia: '2026-12-23', evento: 'INTERROMPIDA' },
        { conteudoId: 'd', dia: '2026-12-22', evento: 'INTERROMPIDA' },
        { conteudoId: 'e', dia: '2026-12-21', evento: 'INTERROMPIDA' },
      ],
    });

    const jornada = planejarJornada(contexto, CONFIG_V1, new Date('2026-12-26T12:00:00Z'));

    expect(jornada.sessoesFeitasNaSemana).toBe(2);
  });
});
