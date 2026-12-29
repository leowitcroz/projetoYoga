import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Acessibilidade básica (F5.8).
 *
 * As duas regras aqui valem para o app inteiro, não para uma lista de telas
 * escolhida a dedo: uma varredura do código acha também a tela que alguém
 * escrever amanhã, e é ela que impede a regra de virar decoração.
 */
const RAIZ = join(process.cwd(), 'src');

function arquivosDeTela(): string[] {
  return readdirSync(RAIZ, { recursive: true, encoding: 'utf-8' })
    .filter((nome) => nome.endsWith('.vue'))
    .map((nome) => join(RAIZ, nome));
}

function conteudo(caminho: string): string {
  return readFileSync(caminho, 'utf-8');
}

function relativo(caminho: string): string {
  return caminho.slice(RAIZ.length + 1).replace(/\\/g, '/');
}

/** `<button>` e `<ion-button>` com a abertura, o miolo e o arquivo. */
const BOTOES = /<(button|ion-button)\b([^>]*)>([\s\S]*?)<\/\1>/g;

function botoesSemRotulo(): string[] {
  const achados: string[] = [];

  for (const arquivo of arquivosDeTela()) {
    for (const botao of conteudo(arquivo).matchAll(BOTOES)) {
      const atributos = botao[2] ?? '';
      const miolo = botao[3] ?? '';

      // O que sobra depois de tirar as tags é o que o leitor de tela anuncia.
      const temTexto = miolo.replace(/<[^>]+>/g, '').trim().length > 0;
      if (temTexto || /aria-label/.test(atributos)) continue;

      achados.push(`${relativo(arquivo)}: ${botao[0].slice(0, 60)}`);
    }
  }

  return achados;
}

function ocorrenciasDeFontePx(): string[] {
  const achados: string[] = [];

  for (const arquivo of [...arquivosDeTela(), join(RAIZ, 'theme', 'variables.css')]) {
    for (const linha of conteudo(arquivo).split('\n')) {
      if (/font-size:\s*[\d.]+px/.test(linha))
        achados.push(`${relativo(arquivo)}: ${linha.trim()}`);
    }
  }

  return achados;
}

/**
 * As duas cores claras da paleta ficam em 3,3:1 e 3,7:1 sobre os fundos da
 * marca — bom para uma faixa decorativa, insuficiente para texto, que a WCAG
 * AA pede em 4,5:1. A tabela inteira está no commit do F5.8.
 */
const CORES_FRACAS = /color:\s*var\(--life-(azul|verde)-claro\)/;

function textosComCorFraca(): string[] {
  const achados: string[] = [];

  for (const arquivo of arquivosDeTela()) {
    for (const linha of conteudo(arquivo).split('\n')) {
      // `background-color` e `outline-color` não são texto; `color:` é.
      if (CORES_FRACAS.test(linha) && !/-color:/.test(linha)) {
        achados.push(`${relativo(arquivo)}: ${linha.trim()}`);
      }
    }
  }

  return achados;
}

describe('Acessibilidade básica', () => {
  it('F5.8: todo botão só de ícone tem rótulo para o leitor de tela', () => {
    expect(botoesSemRotulo()).toEqual([]);
  });

  it('F5.8: nenhum tamanho de fonte em px', () => {
    // px ignora o tamanho de fonte que a pessoa escolheu no sistema.
    expect(ocorrenciasDeFontePx()).toEqual([]);
  });

  it('F5.8: nenhum texto usa as cores claras, que não chegam a 4,5:1', () => {
    expect(textosComCorFraca()).toEqual([]);
  });

  it('F5.8: a varredura enxerga as telas (senão ela passaria vazia)', () => {
    expect(arquivosDeTela().length).toBeGreaterThan(20);
  });
});

/*
 * Contraste de verdade: o par fundo + texto.
 *
 * A regra acima só proíbe texto *na* cor clara. Faltava o caso oposto, e foi
 * por ele que passou o cartão da semana em `MeuProgressoPage`: fundo
 * `--life-verde-claro` (#6b8471, um verde médio) com texto
 * `--life-verde-texto` (#445a4a, verde escuro) dá 1,8:1 — ilegível.
 *
 * Aqui o contraste é calculado, não listado: cor nova na paleta entra na
 * conta sozinha, e nenhuma tabela precisa ser mantida à mão.
 */
function paleta(): Map<string, string> {
  const css = readFileSync(join(RAIZ, 'theme', 'variables.css'), 'utf-8');
  const mapa = new Map<string, string>();

  for (const achado of css.matchAll(/(--life-[\w-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/g)) {
    mapa.set(achado[1]!, achado[2]!);
  }

  return mapa;
}

function paraRgb(hex: string): [number, number, number] {
  const limpo = hex.slice(1);
  const cheio =
    limpo.length === 3
      ? limpo
          .split('')
          .map((c) => c + c)
          .join('')
      : limpo;

  return [0, 2, 4].map((i) => parseInt(cheio.slice(i, i + 2), 16)) as [number, number, number];
}

/** Luminância relativa da WCAG 2.1. */
function luminancia(hex: string): number {
  const canais = paraRgb(hex).map((valor) => {
    const c = valor / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }) as [number, number, number];

  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

function contraste(fundo: string, texto: string): number {
  const [a, b] = [luminancia(fundo), luminancia(texto)].sort((x, y) => y - x) as [number, number];
  return (a + 0.05) / (b + 0.05);
}

/** Resolve `var(--life-x)` ou um hex literal; devolve null para o resto. */
function corDe(valor: string, cores: Map<string, string>): string | null {
  const comVariavel = /var\((--life-[\w-]+)\)/.exec(valor);
  if (comVariavel) return cores.get(comVariavel[1]!) ?? null;

  const hex = /#[0-9a-fA-F]{3,6}\b/.exec(valor);
  return hex ? hex[0] : null;
}

interface Bloco {
  seletor: string;
  corpo: string;
}

function blocosDe(css: string): Bloco[] {
  const blocos: Bloco[] = [];

  for (const achado of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    blocos.push({ seletor: achado[1]!.trim(), corpo: achado[2]! });
  }

  return blocos;
}

function declaracao(corpo: string, propriedade: RegExp): string | null {
  for (const linha of corpo.split(';')) {
    if (propriedade.test(linha)) return linha;
  }
  return null;
}

/**
 * O texto nem sempre está no mesmo bloco do fundo: `.semana` pinta o cartão e
 * `.semana-numero` escreve dentro dele. O projeto nomeia assim em toda parte,
 * então o filho é procurado pelo prefixo do pai.
 */
function paresDeCor(css: string, cores: Map<string, string>): Array<[string, string, string]> {
  const pares: Array<[string, string, string]> = [];
  const blocos = blocosDe(css);

  for (const bloco of blocos) {
    const fundoBruto = declaracao(bloco.corpo, /\bbackground(-color)?\s*:/);
    const fundo = fundoBruto ? corDe(fundoBruto, cores) : null;
    if (!fundo) continue;

    const proprio = declaracao(bloco.corpo, /(^|[\s;])color\s*:/);
    const corPropria = proprio ? corDe(proprio, cores) : null;
    if (corPropria) pares.push([bloco.seletor, fundo, corPropria]);

    /*
     * O prefixo só vale quando o fundo é de uma classe inteira (`.semana`,
     * `.semana.cheia`). Num seletor com descendente ou `:has()` — como
     * `.aceite:has(.caixa-real:checked) .caixa` — o fundo é do elemento lá no
     * fim, a caixinha do checkbox, e não do texto que fica ao lado dela.
     */
    const classe = /^\.([\w-]+)(\.[\w-]+)*$/.exec(bloco.seletor.trim())
      ? /^\.([\w-]+)/.exec(bloco.seletor.trim())?.[1]
      : undefined;
    if (!classe) continue;

    for (const filho of blocos) {
      if (!new RegExp(`^\\.${classe}-[\\w-]+$`).test(filho.seletor.trim())) continue;

      const texto = declaracao(filho.corpo, /(^|[\s;])color\s*:/);
      const cor = texto ? corDe(texto, cores) : null;
      if (cor) pares.push([filho.seletor, fundo, cor]);
    }
  }

  return pares;
}

function paresIlegiveis(): string[] {
  const cores = paleta();
  const achados: string[] = [];

  for (const arquivo of arquivosDeTela()) {
    for (const [seletor, fundo, texto] of paresDeCor(conteudo(arquivo), cores)) {
      const razao = contraste(fundo, texto);
      if (razao >= 4.5) continue;

      achados.push(
        `${relativo(arquivo)} ${seletor}: ${texto} sobre ${fundo} = ${razao.toFixed(2)}:1`,
      );
    }
  }

  return achados;
}

describe('Contraste do par fundo e texto (F5.8)', () => {
  it('a conta da WCAG confere com os valores conhecidos', () => {
    // Preto no branco é 21:1; a mesma cor em si mesma é 1:1.
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 1);
    expect(contraste('#6b8471', '#6b8471')).toBeCloseTo(1, 2);
  });

  it('a varredura enxerga pares de cor (senão ela passaria vazia)', () => {
    const cores = paleta();
    expect(cores.size).toBeGreaterThan(5);

    const total = arquivosDeTela().reduce(
      (soma, arquivo) => soma + paresDeCor(conteudo(arquivo), cores).length,
      0,
    );
    expect(total).toBeGreaterThan(10);
  });

  it('nenhum texto do app fica abaixo de 4,5:1 sobre o seu fundo', () => {
    expect(paresIlegiveis()).toEqual([]);
  });
});
