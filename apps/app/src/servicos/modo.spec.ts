import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Alternar entre a Área do Professor e o Modo Aluno (F6.5.2).
 *
 * O Modo Aluno é o app de verdade, não uma prévia: quem é professor e quer
 * ver o que o aluno vê passa pelo mesmo caminho, com os próprios dados. Por
 * isso quem nunca respondeu o cadastro vai para o cadastro, e não para uma
 * Home que não teria o que recomendar.
 */
vi.mock('./armazenamento.js', () => {
  const caixa = new Map<string, unknown>();
  return {
    guardar: vi.fn(async (chave: string, valor: unknown) => void caixa.set(chave, valor)),
    ler: vi.fn(async (chave: string) => caixa.get(chave) ?? null),
    apagar: vi.fn(async (chave: string) => void caixa.delete(chave)),
    __caixa: caixa,
  };
});

import { alternarModo, carregarModo, definirModo, modo } from './modo';

describe('modo de uso', () => {
  beforeEach(async () => {
    await definirModo('gestao');
  });

  it('alterna entre a gestão e o app do aluno, e devolve para onde ir', async () => {
    await expect(alternarModo({ fezOnboarding: true })).resolves.toBe('/tabs/hoje');
    expect(modo.value).toBe('aluno');

    await expect(alternarModo({ fezOnboarding: true })).resolves.toBe('/gestao');
    expect(modo.value).toBe('gestao');
  });

  it('lembra a escolha entre uma abertura e outra', async () => {
    await definirModo('aluno');
    await carregarModo();
    expect(modo.value).toBe('aluno');
  });

  /*
   * A escolha só é lembrada se alguém a ler na partida. `carregarModo` existia
   * e não tinha chamador nenhum em produção: o `definirModo` escrevia numa
   * chave que ninguém lia, e o teste acima passava porque chama a função à
   * mão. Este aqui confere o chamador.
   */
  it('a partida do app lê o modo guardado', async () => {
    const { readFile } = await import('node:fs/promises');
    const { fileURLToPath } = await import('node:url');
    const { dirname, join } = await import('node:path');

    const main = await readFile(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'main.ts'),
      'utf8',
    );
    expect(main).toContain('carregarModo');
  });

  it('começa na gestão quando nunca houve escolha', async () => {
    const { __caixa } = (await import('./armazenamento.js')) as unknown as {
      __caixa: Map<string, unknown>;
    };
    __caixa.clear();

    await carregarModo();
    expect(modo.value).toBe('gestao');
  });

  /*
   * Review Focus: a Ana foi criada pelo `conta:equipe` e não respondeu nada
   * do cadastro. Sem perfil, o `/hoje` não tem o que recomendar.
   */
  it('manda quem não tem onboarding para o cadastro, não para a Home', async () => {
    await expect(alternarModo({ fezOnboarding: false })).resolves.toBe('/onboarding');
    expect(modo.value).toBe('aluno');
  });

  it('voltar para a gestão nunca depende do onboarding', async () => {
    await definirModo('aluno');
    await expect(alternarModo({ fezOnboarding: false })).resolves.toBe('/gestao');
  });
});
