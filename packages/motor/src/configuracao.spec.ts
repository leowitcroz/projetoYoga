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

  it('as regras de segurança e de estado sobrevivem à leitura', () => {
    // São o bloco mais caro da config: se `lerConfig` as perdesse, o motor
    // passaria a recomendar sem o Bloco 1 e nenhum teste de tipo acusaria.
    const lida = lerConfig(CONFIG_V1);
    expect(lida.seguranca.length).toBe(CONFIG_V1.seguranca.length);
    expect(lida.estado.length).toBe(CONFIG_V1.estado.length);
  });
});
