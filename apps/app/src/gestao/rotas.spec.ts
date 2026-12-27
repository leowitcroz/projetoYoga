import { describe, expect, it } from 'vitest';
import { destinoDepoisDoLogin, podeAbrirGestao, podeAbrirPesos, rotasDaGestao } from './rotas';

/**
 * A porta da área de gestão (F6.5.1, ADM-01).
 *
 * Até a Fase 6.5 o app recusava conta de equipe e mandava o professor ao
 * painel, noutro endereço. Agora é a mesma porta para todo mundo, e o que
 * muda é o destino.
 */
describe('a porta da gestão', () => {
  it('leva professor, master e admin para /gestao depois do login', () => {
    for (const papel of ['PROFESSOR', 'MASTER', 'ADMIN']) {
      expect({ papel, destino: destinoDepoisDoLogin(papel) }).toEqual({
        papel,
        destino: '/gestao',
      });
    }
  });

  it('leva aluno para a aba Hoje', () => {
    expect(destinoDepoisDoLogin('ALUNO')).toBe('/tabs/hoje');
    expect(destinoDepoisDoLogin(undefined)).toBe('/tabs/hoje');
  });

  /*
   * Review Focus: o papel guardado no aparelho é editável por quem tem o
   * aparelho. A tela recusa, e a API continua sendo a autoridade — ela lê o
   * papel do banco a cada pedido, e não do token.
   */
  it('recusa aluno que digita /gestao na barra de endereços', () => {
    expect(podeAbrirGestao('ALUNO')).toBe(false);
    expect(podeAbrirGestao(undefined)).toBe(false);
    expect(podeAbrirGestao('professor')).toBe(false);
  });

  it('só admin alcança os pesos do motor (ADM-08)', () => {
    expect(podeAbrirPesos('ADMIN')).toBe(true);
    for (const papel of ['PROFESSOR', 'MASTER', 'ALUNO', undefined]) {
      expect({ papel, pode: podeAbrirPesos(papel) }).toEqual({ papel, pode: false });
    }
  });

  it('toda rota da gestão exige conta e se identifica como gestão', () => {
    expect(rotasDaGestao.length).toBeGreaterThan(0);
    for (const rota of rotasDaGestao) {
      expect({ path: rota.path, meta: rota.meta }).toEqual({
        path: rota.path,
        meta: { conta: true, gestao: true },
      });
    }
  });
});
