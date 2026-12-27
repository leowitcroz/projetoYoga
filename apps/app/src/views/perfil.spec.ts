import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';

/**
 * Aba Eu — a lista de atalhos.
 *
 * O respiro entre os cartões vem do `gap` da `<ul class="atalhos">`, e `gap`
 * só separa irmãos diretos. Dois atalhos dentro do mesmo `<li>` ficam
 * colados, sem que nenhuma regra de estilo pareça errada. É por isso que a
 * estrutura — um `<li>` por atalho — é o que este teste afirma.
 */

const push = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}));

import PerfilPage from './PerfilPage.vue';
import { sessao } from '@/servicos/sessao';

function montar() {
  return mount(PerfilPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
        MarcaDoTopo: { template: '<div />' },
      },
    },
  });
}

describe('PerfilPage — os atalhos da aba Eu', () => {
  it('dá um <li> a cada atalho, para o gap da lista valer entre todos', () => {
    const tela = montar();
    const itens = tela.findAll('.atalhos > li');
    const atalhos = tela.findAll('.atalhos .atalho');

    expect({ itens: itens.length, atalhos: atalhos.length }).toEqual({
      itens: atalhos.length,
      atalhos: atalhos.length,
    });
  });

  /*
   * F6.5.2 — o caminho de volta. Quem é da equipe e foi ver o app como
   * aluno precisa achar a porta de casa; o aluno nunca vê esta linha.
   */
  it('mostra o caminho de volta para a gestão só para quem é da equipe', () => {
    for (const [papel, esperado] of [
      ['PROFESSOR', true],
      ['MASTER', true],
      ['ADMIN', true],
      ['ALUNO', false],
      [undefined, false],
    ] as const) {
      sessao.value = {
        accessToken: 'a',
        refreshToken: 'r',
        expiraEm: 0,
        usuario: { id: '1', nome: 'Ana', email: 'ana@life.local', papel },
      };
      const tela = montar();

      expect({ papel, mostra: tela.find('[data-atalho="voltar-para-gestao"]').exists() }).toEqual({
        papel,
        mostra: esperado,
      });
    }

    sessao.value = null;
  });

  it('leva "Minha jornada" para a tela da jornada (EU-02)', async () => {
    const tela = montar();
    await tela.get('[data-atalho="jornada"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/tabs/eu/jornada');
  });
});
