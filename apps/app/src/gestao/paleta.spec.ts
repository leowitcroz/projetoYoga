import { readdir, readFile } from 'node:fs/promises';
import { dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * A identidade visual da gestão (F6.5.4).
 *
 * Um dos critérios de saída da Fase 6.5 é que nenhuma tela da gestão use
 * cor fora da paleta `--life-*`. Afirmar isso tela por tela deixaria a
 * próxima tela de fora no dia em que ela nascesse — então este teste lê o
 * diretório inteiro.
 *
 * Foi assim que a paleta do painel separado divergiu sem ninguém notar: o
 * `style.css` dele ainda afirma em comentário que "a paleta é a mesma do
 * app", e o fundo era `#f2f7f9` contra `#f7f4ee`, o verde `#35705f` contra
 * `#4a6250`. Comentário não é teste.
 */
interface Achado {
  arquivo: string;
  linha: number;
  achado: string;
}

/*
 * `dirname(fileURLToPath(import.meta.url))`, e não `new URL('.', ...)`.
 *
 * Sob jsdom o `URL` global é o do jsdom, e ele resolve caminho relativo
 * contra o `baseURI` do documento: `new URL('.', import.meta.url)` devolve
 * `http://localhost:3000/src/gestao/` em vez da pasta no disco. A forma
 * antiga — `.pathname.replace(/^\//, '')` — então virava `src/gestao/`, que
 * o `readdir` resolvia contra o cwd e, por acaso de o cwd ser `apps/app`,
 * existia. Deixava de existir em qualquer outro cwd, e no Linux, quando o
 * `URL` é o do Node, vira `home/runner/...`: caminho relativo que não existe.
 * Convertendo o `import.meta.url` direto, sem base relativa, nada disso
 * acontece.
 */
const PASTA = dirname(fileURLToPath(import.meta.url));

async function arquivosDaGestao(raiz = PASTA): Promise<string[]> {
  const achados: string[] = [];
  for (const entrada of await readdir(raiz, { withFileTypes: true })) {
    const caminho = `${raiz}/${entrada.name}`;
    if (entrada.isDirectory()) achados.push(...(await arquivosDaGestao(caminho)));
    else if (/\.(ts|vue|css)$/.test(entrada.name) && !entrada.name.endsWith('.spec.ts')) {
      achados.push(caminho);
    }
  }
  return achados;
}

async function percorrer(aceita: (linha: string) => string | null): Promise<Achado[]> {
  const achados: Achado[] = [];
  for (const caminho of await arquivosDaGestao()) {
    const linhas = (await readFile(caminho, 'utf8')).split('\n');
    linhas.forEach((linha, i) => {
      const achado = aceita(linha);
      if (achado !== null) {
        achados.push({ arquivo: caminho.slice(caminho.indexOf('gestao')), linha: i + 1, achado });
      }
    });
  }
  return achados;
}

/** Os tokens que o painel antigo usava, e que não existem nesta paleta. */
const DO_PAINEL_ANTIGO = [
  '--azul-profundo',
  'var(--azul)',
  'var(--verde)',
  'var(--fundo',
  'var(--texto',
  'var(--borda',
];

function ocorrenciasEm(proibidos: string[]): Promise<Achado[]> {
  return percorrer((linha) => proibidos.find((termo) => linha.includes(termo)) ?? null);
}

/**
 * Cor escrita à mão. Linha que já usa `var(--life-` passa: é o caso de
 * `rgba(...)` derivado de um token, que não existe hoje mas é legítimo.
 */
function coresLiterais(): Promise<Achado[]> {
  return percorrer((linha) => {
    if (linha.includes('var(--life-')) return null;
    return linha.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/)?.[0] ?? null;
  });
}

describe('a gestão veste a identidade do app', () => {
  it('nenhum arquivo da gestão usa os tokens do painel antigo', async () => {
    expect(await ocorrenciasEm(DO_PAINEL_ANTIGO)).toEqual([]);
  });

  /*
   * A guarda da guarda: se a pasta resolver para um caminho relativo, o
   * `readdir` devolve lista vazia ou lança, e os dois testes acima passam
   * sem ler arquivo nenhum. Foi assim que a forma antiga de resolver o
   * caminho sobreviveu — ela só quebra no Linux, e o Windows não acusava.
   */
  it('a pasta da gestão resolve para um caminho absoluto e com arquivos', async () => {
    expect(isAbsolute(PASTA)).toBe(true);
    expect((await arquivosDaGestao()).length).toBeGreaterThan(10);
  });

  it('nenhum arquivo da gestão traz cor escrita à mão', async () => {
    expect(await coresLiterais()).toEqual([]);
  });

  it('a folha da gestão define as classes que as telas usam', async () => {
    const folha = await readFile(`${PASTA}/gestao.css`, 'utf8');

    for (const classe of [
      '.gestao-tela',
      '.gestao-cartao',
      '.gestao-campo',
      '.gestao-rotulo',
      '.gestao-erro',
      '.gestao-tabela',
      '.gestao-vazio',
    ]) {
      expect({ classe, tem: folha.includes(classe) }).toEqual({ classe, tem: true });
    }
  });
});
