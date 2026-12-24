import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { paraContexto } from './tradutor.js';

/**
 * Trava para uma decisão que depende de outro arquivo lembrar dela.
 *
 * `paraContexto` devolve `saude.alergias: []` de propósito: a etapa 9 do motor
 * ainda não é chamada por esta rota, e fazer dado de saúde circular sem uso vai
 * contra a minimização. A decisão é certa — e falha de um jeito perigoso.
 *
 * No dia em que alguém passar `acervo.receitas` para `recomendarDia` sem abrir
 * este arquivo, a alergia deixa de ser um filtro que não negocia e vira um
 * no-op silencioso: `excluidasPorAlergia: 0`, receita com glúten na tela de quem
 * é celíaco, e nenhum teste vermelho. Não há tipo que acuse isso.
 *
 * Então o teste é a trava: enquanto as alergias chegarem vazias, a rota não pode
 * pedir a etapa 9. Quebra na hora certa, para a pessoa certa, e a mensagem diz o
 * que fazer.
 */
describe('alergias no contexto do motor (COZ-01)', () => {
  const vazio = {
    perfil: null,
    saude: null,
    checkin: {
      sono: 'razoavel' as const,
      energia: 'media' as const,
      corpo: 'normal' as const,
      dor: 'nenhuma' as const,
      estresse: 'tranquilo' as const,
      digestao: 'normal' as const,
      humor: 'equilibrado' as const,
      tempo: 30,
    },
    historico: [],
  };

  it('o tradutor ainda não liga as alergias do cadastro', () => {
    expect(paraContexto(vazio).saude.alergias).toEqual([]);
  });

  it('enquanto as alergias chegarem vazias, a rota de hoje não pede a etapa 9', () => {
    const servico = readFileSync(
      fileURLToPath(new URL('./hoje.service.ts', import.meta.url)),
      'utf-8',
    );

    const pedeReceitas = /acervo\s*:/.test(servico);

    expect(
      pedeReceitas,
      'hoje.service passou a pedir o acervo ao motor. Antes de seguir, ligue as ' +
        'alergias reais em `tradutor.ts` (`perfil.alergias`), senão o filtro de ' +
        'alergia da etapa 9 vira um no-op e a receita com alérgeno aparece.',
    ).toBe(false);
  });
});
