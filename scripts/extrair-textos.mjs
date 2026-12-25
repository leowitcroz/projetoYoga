#!/usr/bin/env node
/**
 * Junta num documento só cada frase que o aluno lê no app (F5.9).
 *
 * A revisão de linguagem é dos professores master, e eles não leem `.vue`.
 * Este extrator varre os templates, separa o que é texto do que é código, e
 * marca o que a seção 9 do plano cobra — promessa de resultado, Ayurveda sem
 * a moldura de leitura tradicional, número com cara de precisão, cobrança.
 *
 * A marcação é um alerta, não um veredito: quem decide é quem revisa. Ela
 * existe para a lista de 600 frases não chegar plana na mesa deles.
 *
 * Uso: node scripts/extrair-textos.mjs > docs/textos-do-app.md
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(process.cwd(), 'apps', 'app', 'src');

/** Só o `<template>`: o `<script>` e o `<style>` não têm frase de aluno. */
function template(fonte) {
  const achado = /<template>([\s\S]*)<\/template>/.exec(fonte);
  return achado ? achado[1] : '';
}

/**
 * Atributos que viram texto na tela.
 *
 * `alt` entra porque é o que o leitor de tela lê, e `aria-label` porque é o
 * nome do botão só de ícone — os dois são texto do aluno tanto quanto o resto.
 */
const ATRIBUTOS = /\b(placeholder|label|alt|aria-label|title)="([^"{}]+)"/g;

/** Interpolação com literal dentro: `{{ 'Salvar' }}`, `? 'Ler' : 'Ver'`. */
const LITERAIS = /'([^'\\]{3,})'/g;

function frasesDoTemplate(fonte) {
  const frases = [];

  for (const [, , valor] of fonte.matchAll(ATRIBUTOS)) frases.push(valor.trim());

  // Interpolações: pega os literais de dentro, joga o resto fora.
  for (const chaves of fonte.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
    for (const [, literal] of chaves[1].matchAll(LITERAIS)) frases.push(literal.trim());
  }

  /*
   * Texto solto: o que sobra depois de tirar comentários, tags e interpolações.
   *
   * Os valores de atributo (entre aspas duplas) saem antes das tags, e não
   * junto: uma arrow function dentro de um `@evento` tem um `>` que fecharia a
   * tag cedo demais, e o resto do atributo vazaria como se fosse frase. O
   * texto que o aluno lê não usa aspas duplas — usa as tipográficas.
   */
  const solto = fonte
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/"[^"]*"/g, '""')
    .replace(/\{\{[\s\S]*?\}\}/g, ' ')
    .replace(/<[^>]*>/g, '\n');

  for (const linha of solto.split('\n')) {
    const texto = linha.trim().replace(/\s+/g, ' ');
    if (texto.length >= 3 && /[a-zà-ú]/i.test(texto)) frases.push(texto);
  }

  return [...new Set(frases)].filter((frase) => !/^[\d\W]+$/.test(frase));
}

/*
 * Os quatro pontos que a seção 9 cobra.
 *
 * O verbo de promessa é o mesmo da ficha do painel: lá ele barra o cadastro,
 * aqui ele só marca a linha, porque a frase pode estar citando a tradição.
 */
const PONTOS = [
  {
    nome: 'promete resultado',
    teste: /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i,
  },
  {
    /*
     * Um rótulo de aba ("Ayurveda") não afirma nada; uma frase afirma. A marca
     * só vale da quinta palavra em diante, ou quando a frase nomeia um dosha,
     * a prakṛti ou a vikṛti — aí ela está dizendo algo sobre a pessoa.
     */
    nome: 'Ayurveda sem a moldura de leitura tradicional',
    teste: (frase) =>
      /\b(ayurv|dosha|vata|pitta|kapha|prak|vik)/i.test(frase) &&
      (frase.split(/\s+/).length >= 5 || /\b(dosha|vata|pitta|kapha|prak|vik)/i.test(frase)) &&
      !/tradi|leitura|milen|cl[áa]ssic/i.test(frase),
  },
  { nome: 'número com cara de precisão', teste: /\d+\s*%|\d+[.,]\d+/ },
  {
    nome: 'cobrança',
    teste: /\b(voc[êe] falhou|perdeu|n[ãa]o praticou|deveria|precisa praticar|est[áa] atrasad)\w*/i,
  },
  {
    nome: 'proibição (a prática fica "fora das sugestões")',
    teste: /\b(proibid|n[ãa]o pode faz)\w*/i,
  },
];

function atencao(frase) {
  return PONTOS.filter(({ teste }) =>
    typeof teste === 'function' ? teste(frase) : teste.test(frase),
  )
    .map(({ nome }) => nome)
    .join('; ');
}

/** O nome da tela como gente lê: `MeuAyurvedaPage.vue` → "Meu Ayurveda". */
function nomeDaTela(arquivo) {
  return arquivo
    .replace(/\.vue$/, '')
    .replace(/Page$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (letra) => letra.toUpperCase());
}

function escapar(frase) {
  return frase.replace(/\|/g, '\\|');
}

const arquivos = readdirSync(RAIZ, { recursive: true, encoding: 'utf-8' })
  .filter((nome) => nome.endsWith('.vue'))
  .sort();

const hoje = new Date().toISOString().slice(0, 10).split('-').reverse().join('/');

const linhas = [
  '# Textos do app — para a revisão dos professores master',
  '',
  `Gerado por \`node scripts/extrair-textos.mjs\` em ${hoje}. Não edite este arquivo à mão:`,
  'ele é o retrato das telas de hoje. Anote o que precisa mudar e devolva para a equipe,',
  'que a mudança acontece no código e o documento é gerado de novo.',
  '',
  '## O que estamos pedindo',
  '',
  'Cada frase abaixo é lida por um aluno. A coluna **ponto de atenção** é um alerta',
  'automático, não um veredito: ela marca o que as regras de linguagem (seção 9 do plano)',
  'cobram, e quem decide se a frase fica são vocês.',
  '',
  'As cinco regras:',
  '',
  '1. Nunca afirmar causa: "você relatou menos estresse", e não "esta prática reduziu seu estresse".',
  '2. Nenhuma prática é proibida: ela fica "fora das sugestões de hoje".',
  '3. Ayurveda sempre identificado como leitura tradicional, sem certeza e sem porcentagens.',
  '4. "Nutrição & Fisiologia" e "Visão Ayurvédica" são seções separadas.',
  '5. Nos pontos de saúde, lembrar que o app não substitui avaliação médica.',
  '',
];

let total = 0;
let marcadas = 0;

for (const arquivo of arquivos) {
  const frases = frasesDoTemplate(template(readFileSync(join(RAIZ, arquivo), 'utf-8')));
  if (frases.length === 0) continue;

  linhas.push(`## ${nomeDaTela(arquivo.split(/[\\/]/).pop())}`, '');
  linhas.push(`\`apps/app/src/${arquivo.replace(/\\/g, '/')}\``, '');
  linhas.push('| Frase | Ponto de atenção |', '|---|---|');

  for (const frase of frases) {
    const ponto = atencao(frase);
    total += 1;
    if (ponto) marcadas += 1;
    linhas.push(`| ${escapar(frase)} | ${ponto} |`);
  }

  linhas.push('');
}

linhas.push(
  '---',
  '',
  `${total} frases em ${arquivos.length} telas; ${marcadas} com ponto de atenção.`,
);

process.stdout.write(linhas.join('\n') + '\n');
