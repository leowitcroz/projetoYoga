import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Os serviços da gestão (F6.5.3).
 *
 * O valor destes testes não é a regra de negócio — ela não mudou. É provar
 * que a migração do painel separado não trocou um caminho de API nem um verbo
 * HTTP pelo caminho, e que quem fala com a rede agora é o `api.ts` do app,
 * que renova a sessão. O painel antigo não renovava: um 401 no meio de uma
 * ficha de 800 linhas punha o professor para fora.
 */
const chamar = vi.fn();
vi.mock('@/servicos/api', () => ({
  chamar: (...args: unknown[]) => chamar(...args),
  ErroDaApi: class extends Error {},
}));

import { aprovar, devolver, enviarParaRevisao, listarConteudos } from './conteudos';
import { aprovarDaFila, devolverDaFila, listarFila, type ItemDaFila } from './fila';
import { listarAlunos } from './alunos';
import { buscarMetricas } from './metricas';
import { configVigente, reverterPara } from './motor';
import { listarReceitas, enviarReceitaParaRevisao } from './receitas';
import { listarOrientacoes } from './orientacoes';
import { definirOrdem, listarPreRequisitos } from './trilhas';
import { listarCursos } from './cursos';
import { listarTermos } from './cozinha';

/** `[caminho, método]` de cada chamada, na ordem. */
function naFila(id: string, tipo: ItemDaFila['tipo']): ItemDaFila {
  return { id, tipo, titulo: 'X', detalhe: '', atualizadoEm: '2026-12-27', autor: null };
}

function chamadas(): [string, string | undefined][] {
  return chamar.mock.calls.map(([caminho, opcoes]) => [
    caminho as string,
    (opcoes as { metodo?: string } | undefined)?.metodo,
  ]);
}

describe('os serviços da gestão falam com os mesmos endereços do painel', () => {
  beforeEach(() => {
    chamar.mockReset();
    chamar.mockResolvedValue([]);
  });

  it('práticas: listar, revisão, aprovação e devolução', async () => {
    await listarConteudos();
    await enviarParaRevisao('abc');
    await aprovar('abc');
    await devolver('abc', 'faltou a estrutura');

    expect(chamadas()).toEqual([
      ['/painel/conteudos', undefined],
      ['/painel/conteudos/abc/revisao', 'POST'],
      ['/painel/conteudos/abc/aprovacao', 'POST'],
      ['/painel/conteudos/abc/devolucao', 'POST'],
    ]);
  });

  it('a devolução leva o comentário do master junto (ADM-06)', async () => {
    await devolver('abc', 'faltou a estrutura');
    const [, opcoes] = chamar.mock.calls.at(0) ?? [];
    expect(opcoes).toMatchObject({ corpo: { comentario: 'faltou a estrutura' } });
  });

  it('fila: os quatro tipos pelo caminho do seu tipo', async () => {
    await listarFila();
    await aprovarDaFila(naFila('r1', 'receita'));
    await devolverDaFila(naFila('o1', 'orientacao'), 'motivo');

    expect(chamadas()).toEqual([
      ['/painel/fila', undefined],
      ['/painel/receitas/r1/aprovacao', 'POST'],
      ['/painel/orientacoes/o1/devolucao', 'POST'],
    ]);
  });

  it('os demais serviços mantêm os caminhos do painel', async () => {
    chamar.mockResolvedValue({});
    await listarAlunos();
    await buscarMetricas();
    await configVigente();
    await reverterPara('v3');
    await listarReceitas();
    await enviarReceitaParaRevisao('r1');
    await listarOrientacoes();
    await listarCursos();
    await listarPreRequisitos('t1');
    await definirOrdem('t1', ['a', 'b']);
    await listarTermos('categorias');

    expect(chamadas().map(([caminho]) => caminho)).toEqual([
      '/painel/alunos',
      '/painel/metricas',
      '/painel/motor/config',
      '/painel/motor/config/v3/reverter',
      '/painel/receitas',
      '/painel/receitas/r1/revisao',
      '/painel/orientacoes',
      '/painel/cursos',
      '/painel/trilhas/pre-requisitos?trilha=t1',
      '/painel/trilhas/t1/aulas',
      '/painel/cozinha/categorias',
    ]);
  });

  /*
   * Nenhum serviço traz consigo um `api.ts` próprio. O do painel antigo
   * não renovava token — um 401 no meio de uma ficha de 800 linhas punha o
   * professor para fora — e guardava a sessão em `localStorage` em vez do
   * cofre. Copiar o arquivo junto traria os dois defeitos de volta sem que
   * nenhum teste de caminho percebesse.
   */
  it('nenhum serviço da gestão tem um `api` próprio', async () => {
    const { readdir, readFile } = await import('node:fs/promises');
    const { fileURLToPath } = await import('node:url');
    const { dirname } = await import('node:path');
    // Convertendo o `import.meta.url` direto: sob jsdom o `URL` global
    // resolve `new URL('.', ...)` contra o endereço do servidor de teste, não
    // contra o arquivo no disco. Ver o comentário em `gestao/paleta.spec.ts`.
    const pasta = dirname(fileURLToPath(import.meta.url));

    const suspeitos: string[] = [];
    for (const arquivo of await readdir(pasta)) {
      if (!arquivo.endsWith('.ts') || arquivo.endsWith('.spec.ts')) continue;
      const texto = await readFile(`${pasta}/${arquivo}`, 'utf8');
      if (/from '\.\/api/.test(texto) || !texto.includes("from '@/servicos/api'")) {
        suspeitos.push(arquivo);
      }
    }

    expect(suspeitos).toEqual([]);
  });
});
