import { describe, expect, it } from 'vitest';
import { CONFIG_V1, lerConfig } from './configuracao.js';

describe('EngineConfig — seções das etapas 7 a 9 e da jornada', () => {
  it('CONFIG_V1 traz as quatro seções novas', () => {
    expect(CONFIG_V1.aprender.bonusTrilha).toBe(10);
    expect(CONFIG_V1.ayurveda.sinaisParaConfiar).toBe(2);
    expect(CONFIG_V1.cozinha.pesos).toEqual({
      objetivo: 40,
      digestao: 25,
      ayurveda: 20,
      horario: 15,
    });
    expect(CONFIG_V1.jornada.sessoesPadrao).toBe(3);
    expect(CONFIG_V1.jornada.janelaDeRevisaoDias).toBe(30);
  });

  it('os pesos da cozinha somam 100', () => {
    const soma = Object.values(CONFIG_V1.cozinha.pesos).reduce((a, b) => a + b, 0);
    expect(soma).toBe(100);
  });
});

describe('lerConfig', () => {
  // A config é persistida desde a F2.2 e editável no painel (F3.11), então a
  // versão guardada no banco é sempre mais velha que o código. Uma linha
  // gravada antes destas seções existirem não pode derrubar o motor.
  it('config sem as seções novas recebe os padrões', () => {
    const antiga = { ...CONFIG_V1, aprender: undefined, jornada: undefined };
    const lida = lerConfig(antiga);
    expect(lida.aprender.bonusTrilha).toBe(10);
    expect(lida.jornada.sessoesPadrao).toBe(3);
  });

  it('config com uma seção nova preenchida mantém o valor editado', () => {
    const editada = { ...CONFIG_V1, jornada: { sessoesPadrao: 5, janelaDeRevisaoDias: 45 } };
    const lida = lerConfig(editada);
    expect(lida.jornada.sessoesPadrao).toBe(5);
    expect(lida.jornada.janelaDeRevisaoDias).toBe(45);
    // E as seções que ela não tocou continuam valendo o padrão.
    expect(lida.cozinha.pesos.objetivo).toBe(40);
  });

  it('entrada que não é objeto devolve a config padrão inteira', () => {
    expect(lerConfig(null).versao).toBe('v1');
    expect(lerConfig(undefined).jornada.sessoesPadrao).toBe(3);
    expect(lerConfig('v1').cozinha.pesos.horario).toBe(15);
  });

  it('pesos parciais recebem os padrões, e não um objeto pela metade', () => {
    // Achado da revisão: `...lida` substituía `pesos` inteiro. Um editor que
    // mandasse `{ estado: 40 }` sumia com os outros seis, e todo o score virava
    // NaN — com o ranking em NaN o `sort` não reordena, e a "recomendação"
    // passava a ser o primeiro item do array do catálogo.
    const lida = lerConfig({ pesos: { estado: 40 } });

    expect(lida.pesos.estado).toBe(40);
    expect(lida.pesos.objetivoPrincipal).toBe(25);
    expect(Object.values(lida.pesos).every((n) => Number.isFinite(n))).toBe(true);
  });

  it('modificadores e janela de tempo parciais também recebem os padrões', () => {
    const lida = lerConfig({
      modificadores: { continuidade: 20 },
      tempo: { tolerancia: 10 },
    });

    expect(lida.modificadores.continuidade).toBe(20);
    expect(lida.modificadores.repeticaoOntem).toBe(-15);
    expect(lida.modificadores.fatiaDeDescoberta).toBe(0.15);
    expect(lida.tempo.tolerancia).toBe(10);
    expect(lida.tempo.penalidadeMaxima).toBe(15);
  });

  it('nenhum número da config lida sai indefinido ou NaN', () => {
    // A garantia que o docblock promete, verificada de uma vez para o objeto
    // todo, em vez de campo a campo.
    const lida = lerConfig({ pesos: { estado: 1 }, cozinha: { pesos: { objetivo: 1 } } });
    const numeros = JSON.stringify(lida).match(/:\s*(null|NaN)/g);

    expect(numeros).toBeNull();
  });

  it('as regras de segurança e de estado sobrevivem à leitura', () => {
    // São o bloco mais caro da config: se `lerConfig` as perdesse, o motor
    // passaria a recomendar sem o Bloco 1 e nenhum teste de tipo acusaria.
    const lida = lerConfig(CONFIG_V1);
    expect(lida.seguranca.length).toBe(CONFIG_V1.seguranca.length);
    expect(lida.estado.length).toBe(CONFIG_V1.estado.length);
  });
});

describe('lerConfig sobre uma base', () => {
  it('mescla sobre a base dada, e não sobre a v1', () => {
    // ADM-08: o editor do painel manda só o que mudou, e o que não veio tem de
    // continuar sendo o da versão vigente — não o da v1. Sem isto, salvar um
    // peso desfazia silenciosamente todas as edições anteriores.
    const v2 = lerConfig({ pesos: { ...CONFIG_V1.pesos, estado: 25, objetivoPrincipal: 30 } });
    const v3 = lerConfig({ jornada: { sessoesPadrao: 5, janelaDeRevisaoDias: 30 } }, v2);

    expect(v3.pesos.estado).toBe(25);
    expect(v3.jornada.sessoesPadrao).toBe(5);
  });

  it('a base também é completada quando vem pela metade', () => {
    const base = { pesos: { estado: 40 } } as unknown;
    const lida = lerConfig({}, base);

    expect(lida.pesos.estado).toBe(40);
    expect(lida.pesos.historico).toBe(CONFIG_V1.pesos.historico);
    expect(lida.seguranca.length).toBe(CONFIG_V1.seguranca.length);
  });

  it('sem base, continua mesclando sobre a v1', () => {
    expect(lerConfig({ pesos: { estado: 40 } }).pesos.historico).toBe(CONFIG_V1.pesos.historico);
  });
});

describe('lerConfig e as chaves ausentes', () => {
  // O DTO da API é uma classe, e com `useDefineForClassFields` (padrão a
  // partir do ES2022) toda propriedade opcional existe no objeto valendo
  // `undefined`. Espalhá-la por cima da base apagaria o valor que estava lá:
  // salvar um peso zeraria, em silêncio, tudo que o corpo não mencionou.
  const base = { ...CONFIG_V1, demandaMaximaConservadora: 3, diasParaPersistencia: 7 };

  it('não deixa `undefined` apagar um valor da base', () => {
    const lida = lerConfig(
      { jornada: { sessoesPadrao: 4 }, demandaMaximaConservadora: undefined },
      base,
    );

    expect(lida.demandaMaximaConservadora).toBe(3);
    expect(lida.diasParaPersistencia).toBe(7);
    expect(lida.jornada.sessoesPadrao).toBe(4);
  });

  it('não deixa `undefined` apagar um valor dentro de uma seção', () => {
    const lida = lerConfig({ jornada: { sessoesPadrao: 4, janelaDeRevisaoDias: undefined } }, base);

    expect(lida.jornada.sessoesPadrao).toBe(4);
    expect(lida.jornada.janelaDeRevisaoDias).toBe(CONFIG_V1.jornada.janelaDeRevisaoDias);
  });

  it('`null` continua sendo um valor, e não um buraco', () => {
    // Só `undefined` quer dizer "não mandei". Confundir os dois esconderia um
    // campo que a pessoa esvaziou de propósito.
    const lida = lerConfig({ tempo: { tolerancia: 0 } }, base);

    expect(lida.tempo.tolerancia).toBe(0);
  });

  it('MOT-20: a config traz as ocorrencias minimas e os efeitos da aba 06', () => {
    expect(CONFIG_V1.aprendizado.ocorrenciasMinimas['APR-006']).toBe(3);
    expect(CONFIG_V1.aprendizado.ocorrenciasMinimas['APR-001']).toBe(5);
    expect(CONFIG_V1.aprendizado.efeitos['APR-002']).toBe(-5);
    expect(CONFIG_V1.aprendizado.efeitos['APR-004']).toBe(-4);
  });

  it('MOT-20: as janelas de recencia e o teto da soma sao configuraveis', () => {
    expect(CONFIG_V1.aprendizado.janelaAlta).toBe(30);
    expect(CONFIG_V1.aprendizado.janelaMedia).toBe(90);
    expect(CONFIG_V1.aprendizado.historicoMaximo).toBe(90);
    expect(CONFIG_V1.aprendizado.tetoDaSoma).toBe(12);
  });

  it('MOT-20: config gravada antes da Fase 6 ganha a secao de aprendizado ao ser lida', () => {
    const semAprendizado: Record<string, unknown> = { ...CONFIG_V1 };
    delete semAprendizado.aprendizado;

    expect(lerConfig(semAprendizado).aprendizado).toEqual(CONFIG_V1.aprendizado);
  });

  it('MOT-20: zerar um efeito no painel nao apaga os outros da secao', () => {
    const lida = lerConfig({
      aprendizado: { efeitos: { ...CONFIG_V1.aprendizado.efeitos, 'APR-005': 0 } },
    });

    expect(lida.aprendizado.efeitos['APR-005']).toBe(0);
    expect(lida.aprendizado.efeitos['APR-001']).toBe(5);
    expect(lida.aprendizado.janelaAlta).toBe(30);
  });
});
