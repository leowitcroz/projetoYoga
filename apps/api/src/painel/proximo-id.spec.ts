import { describe, expect, it } from 'vitest';
import { proximoId } from './proximo-id.js';

describe('proximoId', () => {
  it('começa em 001 quando não há nenhum', () => {
    expect(proximoId('REC-', [])).toBe('REC-001');
  });

  it('continua de onde o acervo parou', () => {
    expect(proximoId('REC-', ['REC-001', 'REC-017', 'REC-009'])).toBe('REC-018');
  });

  it('passa de 999 sem truncar', () => {
    expect(proximoId('PRAT-', ['PRAT-999'])).toBe('PRAT-1000');
  });

  it('ignora id do prefixo que não termina em número', () => {
    // Um id escrito à mão, ou de teste, ordena acima de REC-018 em texto. Lido
    // como número, virava NaN e o gerador devolvia "REC-NaN" — que colide com
    // ele mesmo na tentativa seguinte, e o cadastro falhava sem explicação.
    expect(proximoId('REC-', ['REC-018', 'REC-FILA-1766', 'REC-NA-FILA-NAO-1'])).toBe('REC-019');
  });

  it('ignora id de outro prefixo', () => {
    expect(proximoId('REC-', ['PRAT-040', 'REC-002'])).toBe('REC-003');
  });

  it('devolve o primeiro quando só há ids tortos', () => {
    expect(proximoId('REC-', ['REC-abc'])).toBe('REC-001');
  });
});
