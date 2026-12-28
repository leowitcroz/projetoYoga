import { describe, expect, it } from 'vitest';
import {
  destinoDaAbertura,
  destinoDepoisDoLogin,
  podeAbrirGestao,
  podeAbrirPesos,
  rotaBloqueada,
  rotasDaGestao,
} from './rotas';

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

  /*
   * Reabrir o app não é entrar de novo. O guard mandava todo mundo para
   * `/tabs/hoje` quando a rota inicial era `/` — regra de antes da fase, de
   * quando conta de equipe nem entrava no app. A professora que fechasse e
   * reabrisse caía na Home do aluno, provavelmente vazia porque ela não fez
   * onboarding, e tinha de ir em Eu → Área do Professor toda vez.
   */
  it('quem é da equipe reabre o app na gestão', () => {
    for (const papel of ['PROFESSOR', 'MASTER', 'ADMIN']) {
      expect({ papel, destino: destinoDaAbertura(papel, 'gestao') }).toEqual({
        papel,
        destino: '/gestao',
      });
    }
  });

  it('quem escolheu o Modo Aluno reabre no app do aluno', () => {
    expect(destinoDaAbertura('PROFESSOR', 'aluno')).toBe('/tabs/hoje');
  });

  it('o aluno reabre na aba Hoje, qualquer que seja o modo guardado', () => {
    expect(destinoDaAbertura('ALUNO', 'gestao')).toBe('/tabs/hoje');
    expect(destinoDaAbertura(undefined, 'gestao')).toBe('/tabs/hoje');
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
      expect({ path: rota.path, conta: rota.meta?.conta, gestao: rota.meta?.gestao }).toEqual({
        path: rota.path,
        conta: true,
        gestao: true,
      });
    }
  });

  /*
   * ADM-08: esconder o atalho no menu não basta. Quem digita o endereço
   * entraria na tela, mexeria nos pesos e só descobriria no 403 da API — e a
   * tela cheia de campos sugere que a pessoa pode usá-los.
   */
  it('a rota dos pesos se marca como rota de pesos', () => {
    const motor = rotasDaGestao.find((rota) => rota.path === '/gestao/motor');
    expect(motor?.meta?.pesos).toBe(true);
  });

  it('quem não é admin não entra na rota de pesos nem digitando o endereço', () => {
    const meta = { gestao: true, pesos: true };
    expect(rotaBloqueada(meta, 'PROFESSOR')).toBe('/gestao');
    expect(rotaBloqueada(meta, 'MASTER')).toBe('/gestao');
    expect(rotaBloqueada(meta, 'ADMIN')).toBe(null);
  });

  it('o aluno continua fora da gestão inteira, e vai para a Home', () => {
    expect(rotaBloqueada({ gestao: true }, 'ALUNO')).toBe('/tabs/hoje');
    expect(rotaBloqueada({ gestao: true }, 'PROFESSOR')).toBe(null);
    expect(rotaBloqueada({}, 'ALUNO')).toBe(null);
  });
});
