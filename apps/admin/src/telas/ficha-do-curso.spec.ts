import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A rota é mutável para que um teste possa abrir a ficha de um curso que já
// existe, e não só a ficha nova.
const rota = vi.hoisted(() => ({ params: {} as Record<string, string> }));

vi.mock('vue-router', () => ({
  useRoute: () => rota,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock('../servicos/cursos.js', async () => {
  const real =
    await vi.importActual<typeof import('../servicos/cursos.js')>('../servicos/cursos.js');
  return {
    ...real,
    criarCurso: vi.fn(async () => ({ id: 'CUR-019' })),
    buscarCurso: vi.fn(),
    atualizarCurso: vi.fn(),
    enviarCursoParaRevisao: vi.fn(),
  };
});

import FichaDoCurso from './FichaDoCurso.vue';
import {
  atualizarCurso as atualizarCursoReal,
  buscarCurso as buscarCursoReal,
  criarCurso as criarCursoReal,
} from '../servicos/cursos.js';

const criarCurso = vi.mocked(criarCursoReal);
const buscarCurso = vi.mocked(buscarCursoReal);
const atualizarCurso = vi.mocked(atualizarCursoReal);

/**
 * A ficha de curso do painel (F5.1b, EDU-01, EDU-02).
 *
 * O curso e as aulas são a mesma ficha: a aula não tem vida própria, e um
 * formulário separado por aula faria o professor salvar seis vezes para
 * publicar um curso de seis aulas.
 */
describe('Ficha do curso', () => {
  beforeEach(() => {
    criarCurso.mockClear();
    buscarCurso.mockReset();
    atualizarCurso.mockClear();
    rota.params = {};
  });

  function montar(): VueWrapper {
    return mount(FichaDoCurso, { global: { stubs: { RouterLink: true } } });
  }

  async function preencher(tela: VueWrapper) {
    await tela.find('input[name=titulo]').setValue('Filosofia do Yoga 1');
    await tela.find('select[name=tema]').setValue('filosofia');
  }

  it('F5.1b: a ficha salva curso e aulas juntos, numerando a ordem', async () => {
    const tela = montar();
    await flushPromises();
    await preencher(tela);

    await tela.find('[data-acao="nova-aula"]').trigger('click');
    await tela.find('[data-aula="0"] input[name=aula-titulo]').setValue('O que é Yoga');
    await tela.find('[data-aula="0"] select[name=aula-tipo]').setValue('texto');
    await tela.find('[data-aula="0"] textarea[name=aula-texto]').setValue('Yoga é união.');

    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    const enviado = criarCurso.mock.calls[0]![0];
    expect(enviado.titulo).toBe('Filosofia do Yoga 1');
    expect(enviado.aulas).toHaveLength(1);
    expect(enviado.aulas[0]).toMatchObject({ titulo: 'O que é Yoga', tipo: 'texto' });
  });

  it('EDU-02: a ordem das aulas é a da lista, e dá para subir uma', async () => {
    const tela = montar();
    await flushPromises();
    await preencher(tela);

    await tela.find('[data-acao="nova-aula"]').trigger('click');
    await tela.find('[data-aula="0"] input[name=aula-titulo]').setValue('Primeira');
    await tela.find('[data-acao="nova-aula"]').trigger('click');
    await tela.find('[data-aula="1"] input[name=aula-titulo]').setValue('Segunda');

    await tela.find('[data-aula="1"] [data-acao="subir"]').trigger('click');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    const enviado = criarCurso.mock.calls[0]![0];
    expect(enviado.aulas.map((aula) => aula.titulo)).toEqual(['Segunda', 'Primeira']);
  });

  it('Review Focus 4: sem aula, não dá para enviar para revisão, e a tela explica', async () => {
    rota.params = { id: 'CUR-001' };
    buscarCurso.mockResolvedValue({
      id: 'CUR-001',
      titulo: 'Curso vazio',
      tema: 'filosofia',
      nivel: 1,
      status: 'RASCUNHO',
      aulas: [],
    });

    const tela = montar();
    await flushPromises();

    expect(tela.find('[data-acao="revisao"]').attributes('disabled')).toBeDefined();
    expect(tela.text()).toMatch(/pelo menos uma aula/i);
  });

  it('ADM-05: o professor vê o comentário do master na devolução', async () => {
    rota.params = { id: 'CUR-002' };
    buscarCurso.mockResolvedValue({
      id: 'CUR-002',
      titulo: 'Curso devolvido',
      tema: 'yoga',
      nivel: 2,
      status: 'DEVOLVIDO',
      comentarioRevisao: 'Falta citar a fonte do segundo capítulo.',
      aulas: [{ id: 'CUR-002-A1', titulo: 'Aula', tipo: 'texto', duracaoMin: 5, ordem: 1 }],
    });

    const tela = montar();
    await flushPromises();

    expect(tela.text()).toContain('Falta citar a fonte do segundo capítulo.');
    expect(tela.find('[data-acao="revisao"]').attributes('disabled')).toBeUndefined();
  });

  it('F3.10: num curso aprovado, a tela avisa que a edição espera revisão', async () => {
    rota.params = { id: 'CUR-003' };
    buscarCurso.mockResolvedValue({
      id: 'CUR-003',
      titulo: 'Curso no ar',
      tema: 'yoga',
      nivel: 2,
      status: 'APROVADO',
      aulas: [{ id: 'CUR-003-A1', titulo: 'Aula', tipo: 'texto', duracaoMin: 5, ordem: 1 }],
    });

    const tela = montar();
    await flushPromises();

    await tela.find('input[name=titulo]').setValue('Curso no ar (revisado)');
    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(atualizarCurso).toHaveBeenCalled();
    expect(tela.text()).toMatch(/continua valendo até o master aprovar/i);
  });

  it('seção 9: avisa antes de salvar quando o texto promete resultado', async () => {
    const tela = montar();
    await flushPromises();
    await preencher(tela);
    await tela.find('input[name=titulo]').setValue('Yoga que cura a ansiedade');
    await tela.find('[data-acao="nova-aula"]').trigger('click');
    await tela.find('[data-aula="0"] input[name=aula-titulo]').setValue('Aula');

    await tela.find('[data-acao="salvar"]').trigger('click');
    await flushPromises();

    expect(criarCurso).not.toHaveBeenCalled();
    expect(tela.text()).toMatch(/afirma resultado/i);
  });
});
