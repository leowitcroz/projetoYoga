#!/usr/bin/env node
/**
 * Roda a simulacao de tres semanas da Ana e imprime o resultado (F6.6).
 *
 * O teste automatizado `packages/motor/src/simulador.spec.ts` afirma o que o
 * criterio de saida da Fase 6 cobra. Este script existe para o outro uso: ler
 * a sequencia com os proprios olhos quando uma regra de aprendizado muda, e
 * ver onde ela entra. Mesma funcao pura, mesma saida — nada aqui decide nada.
 *
 * O console do Windows e cp1252, entao a saida vai sem acento de proposito.
 *
 * Uso: npm run build -w @life/motor && node scripts/simular.mjs
 */
import { CATALOGO_DE_TESTE, CONFIG_V1, simularSemanas } from '../packages/motor/dist/index.js';
import { ANA_T01 } from '../packages/motor/dist/contexto-de-teste.js';

const INICIO = '2026-12-01';
const SEMANAS = 3;

function coluna(texto, largura) {
  return String(texto ?? '-')
    .padEnd(largura)
    .slice(0, largura);
}

const dias = simularSemanas(ANA_T01, CATALOGO_DE_TESTE, CONFIG_V1, SEMANAS, INICIO);

console.log('Simulacao T01 (Ana) — %d dias a partir de %s', dias.length, INICIO);
console.log('');
console.log(
  coluna('dia', 12) +
    coluna('principal', 12) +
    coluna('min', 5) +
    coluna('modalidade', 14) +
    coluna('descoberta', 12) +
    'aprendizado',
);

for (const dia of dias) {
  console.log(
    coluna(dia.dia, 12) +
      coluna(dia.principal?.id, 12) +
      coluna(dia.principal?.duracaoMin, 5) +
      coluna(dia.principal?.modalidade, 14) +
      coluna(dia.descoberta?.id, 12) +
      (dia.regrasAprendizado.length > 0 ? dia.regrasAprendizado.join(' ') : '-'),
  );
}
