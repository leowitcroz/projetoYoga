import { describe, expect, it } from 'vitest';
import { CATALOGO_DE_TESTE } from '@life/motor';
import { CATALOGO_DE_DEV, NOMES_DAS_TRILHAS_DE_DEV } from './catalogo-de-dev.js';

/**
 * O catálogo de desenvolvimento existe para ser testado à mão no aparelho, e é
 * justamente por isso que ele precisa de guarda automático: um id repetido ou
 * uma carga esquecida só apareceriam como "o app está estranho", horas depois,
 * sem ninguém desconfiar do seed.
 */
describe('Catálogo de desenvolvimento', () => {
  it('não repete id, nem colide com o catálogo dos testes do motor', () => {
    const ids = CATALOGO_DE_DEV.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    const doMotor = new Set(CATALOGO_DE_TESTE.map((item) => item.id));
    expect(ids.filter((id) => doMotor.has(id))).toEqual([]);
  });

  it('não altera o catálogo dos testes do motor', () => {
    // A razão de o arquivo existir. Se alguém um dia mover conteúdo para lá, as
    // asserções de dezenas de testes do motor mudam de significado em silêncio.
    expect(CATALOGO_DE_TESTE).toHaveLength(22);
  });

  it('oferece prática aprovada em cada faixa de tempo que o check-in permite', () => {
    for (const duracao of [10, 15, 20, 30, 45, 60]) {
      const naFaixa = CATALOGO_DE_DEV.filter(
        (item) => item.duracaoMin === duracao && item.aprovado,
      );
      expect(naFaixa.length, `nenhuma prática de ${duracao} min`).toBeGreaterThan(0);
    }
  });

  it('dá a quem está no básico uma opção de 45 e de 60 minutos', () => {
    // O que faltava no catálogo de teste: as duas práticas de 60 minutos de lá
    // são de nível 4 e 5, que a experiência `básico` não abre. Quem reservava
    // uma hora recebia, na melhor das hipóteses, 45 minutos.
    for (const duracao of [45, 60]) {
      const acessiveis = CATALOGO_DE_DEV.filter(
        (item) => item.duracaoMin === duracao && item.nivelTecnico <= 2 && item.area === 'asanas',
      );
      expect(acessiveis.length, `nada de ${duracao} min até o nível 2`).toBeGreaterThan(0);
    }
  });

  it('cobre as nove modalidades entre os dois catálogos', () => {
    const presentes = new Set([...CATALOGO_DE_TESTE, ...CATALOGO_DE_DEV].map((i) => i.modalidade));
    for (const modalidade of [
      'hatha',
      'vinyasa',
      'ashtanga',
      'restaurativo',
      'yin',
      'nidra',
      'pranayama',
      'meditacao',
      'mobilidade',
    ]) {
      expect(presentes.has(modalidade as never), `falta ${modalidade}`).toBe(true);
    }
  });

  it('declara as três cargas de dor em toda prática de ásana', () => {
    // Sem esse dado os filtros de dor não têm o que filtrar: é exatamente o que
    // faltava no catálogo de teste, onde só três de vinte e duas práticas
    // declaram carga cervical.
    const semCarga = CATALOGO_DE_DEV.filter(
      (item) =>
        item.area === 'asanas' &&
        (item.cargaCervical === undefined ||
          item.cargaLombar === undefined ||
          item.cargaJoelho === undefined),
    ).map((item) => item.id);

    expect(semCarga).toEqual([]);
  });

  it('tem prática de carga alta em cada região, para os filtros terem o que excluir', () => {
    const alta = (campo: 'cargaCervical' | 'cargaLombar' | 'cargaJoelho') =>
      CATALOGO_DE_DEV.filter((item) => (item[campo] ?? 0) >= 3);

    expect(alta('cargaCervical').length, 'nenhuma carga cervical 3').toBeGreaterThan(0);
    expect(alta('cargaLombar').length, 'nenhuma carga lombar 3').toBeGreaterThan(0);
    expect(alta('cargaJoelho').length, 'nenhuma carga joelho 3').toBeGreaterThan(0);
  });

  it('tem carga 2 com versão adaptada, para o SEG-002 adaptar em vez de bloquear', () => {
    const adaptaveis = CATALOGO_DE_DEV.filter(
      (item) => item.cargaCervical === 2 && item.temVersaoAdaptada === true,
    );

    expect(adaptaveis.length).toBeGreaterThan(0);
  });

  it('nomeia toda trilha que as práticas citam', () => {
    const trilhas = new Set(
      CATALOGO_DE_DEV.map((item) => item.trilhaId).filter((id): id is string => id !== undefined),
    );

    for (const id of trilhas) {
      expect(NOMES_DAS_TRILHAS_DE_DEV[id], `trilha ${id} sem nome`).toBeTruthy();
    }
  });

  it('numera as aulas da trilha a partir de 1, sem buraco', () => {
    // Desde a correção do PER-008 a ordem é pré-requisito: uma trilha que pula
    // da aula 1 para a 3 deixa a 3 fora do ranking para sempre.
    for (const id of Object.keys(NOMES_DAS_TRILHAS_DE_DEV)) {
      const ordens = CATALOGO_DE_DEV.filter((item) => item.trilhaId === id)
        .map((item) => item.ordemTrilha)
        .sort((a, b) => (a ?? 0) - (b ?? 0));

      expect(ordens).toEqual(ordens.map((_, indice) => indice + 1));
    }
  });
});
