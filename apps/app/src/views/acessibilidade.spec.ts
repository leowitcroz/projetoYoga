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
