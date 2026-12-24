import { describe, expect, it } from 'vitest';
import {
  comoFicha,
  patchDeAprovacao,
  patchDeDevolucao,
  patchDeEdicao,
  patchDeRevisao,
  statusVisivel,
  type LinhaComFluxo,
} from './fluxo-de-aprovacao.js';

/**
 * O fluxo Rascunho → Em revisão → Aprovado/Devolvido (ADM-06), sem banco.
 *
 * Mora aqui porque as três entidades que passam por ele — prática, receita e
 * orientação — tinham de repetir as mesmas decisões, e é nelas que estava o
 * bug do F3.10: a edição de algo publicado derrubava a versão no ar.
 */
function linha(parcial: Partial<LinhaComFluxo> = {}): LinhaComFluxo {
  return {
    status: 'RASCUNHO',
    statusDoPendente: null,
    rascunhoPendente: null,
    ...parcial,
  };
}

describe('comoFicha', () => {
  it('devolve o objeto quando o Json é um objeto', () => {
    expect(comoFicha({ titulo: 'Um' })).toEqual({ titulo: 'Um' });
  });

  it('devolve null para o que não é objeto', () => {
    // O Prisma entrega `Json?` como JsonValue: pode ser número, texto ou lista.
    expect(comoFicha(null)).toBeNull();
    expect(comoFicha(42)).toBeNull();
    expect(comoFicha('texto')).toBeNull();
    expect(comoFicha(['a'])).toBeNull();
  });
});

describe('statusVisivel', () => {
  it('é o status da linha quando não há edição pendente', () => {
    expect(statusVisivel(linha({ status: 'APROVADO' }))).toBe('APROVADO');
  });

  it('é o da edição pendente quando existe uma', () => {
    // F3.10: o `status` segue APROVADO porque a versão publicada continua no
    // ar; quem edita precisa ver "em revisão".
    expect(statusVisivel(linha({ status: 'APROVADO', statusDoPendente: 'EM_REVISAO' }))).toBe(
      'EM_REVISAO',
    );
  });
});

describe('patchDeEdicao', () => {
  it('grava nas colunas o que ainda não foi publicado', () => {
    const patch = patchDeEdicao(linha({ status: 'RASCUNHO' }), { titulo: 'Novo' });
    expect(patch.nasColunas).toBe(true);
    expect(patch.dados).toMatchObject({ titulo: 'Novo', statusDoPendente: null });
  });

  it('guarda a edição de algo publicado sem tocar nas colunas', () => {
    const patch = patchDeEdicao(linha({ status: 'APROVADO' }), { titulo: 'Novo' });

    expect(patch.nasColunas).toBe(false);
    expect(patch.dados).toEqual({
      rascunhoPendente: { titulo: 'Novo' },
      statusDoPendente: 'EM_REVISAO',
      comentarioRevisao: null,
    });
  });

  it('a segunda edição de algo publicado substitui a primeira, ainda sem publicar', () => {
    const atual = linha({
      status: 'APROVADO',
      statusDoPendente: 'DEVOLVIDO',
      rascunhoPendente: { titulo: 'Primeira' },
    });
    const patch = patchDeEdicao(atual, { titulo: 'Segunda' });

    expect(patch.nasColunas).toBe(false);
    expect(patch.dados.rascunhoPendente).toEqual({ titulo: 'Segunda' });
    expect(patch.dados.statusDoPendente).toBe('EM_REVISAO');
  });
});

describe('patchDeRevisao', () => {
  it('recusa o que já está na fila, com o nome da coisa na mensagem', () => {
    expect(() => patchDeRevisao(linha({ status: 'EM_REVISAO' }), 'Esta receita')).toThrow(
      'Esta receita já está na fila de revisão',
    );
    expect(() =>
      patchDeRevisao(linha({ status: 'APROVADO', statusDoPendente: 'EM_REVISAO' })),
    ).toThrow(/já está/i);
  });

  it('manda o rascunho para a fila', () => {
    expect(patchDeRevisao(linha({ status: 'RASCUNHO' }))).toEqual({
      status: 'EM_REVISAO',
      comentarioRevisao: null,
    });
  });

  it('manda a edição pendente para a fila sem mexer no que está no ar', () => {
    const patch = patchDeRevisao(linha({ status: 'APROVADO', statusDoPendente: 'DEVOLVIDO' }));
    expect(patch).toEqual({ statusDoPendente: 'EM_REVISAO', comentarioRevisao: null });
  });
});

describe('patchDeAprovacao', () => {
  it('recusa o que não está em revisão', () => {
    expect(() => patchDeAprovacao(linha({ status: 'RASCUNHO' }))).toThrow(/em revisão/i);
    expect(() => patchDeAprovacao(linha({ status: 'APROVADO' }))).toThrow(/em revisão/i);
    expect(() =>
      patchDeAprovacao(linha({ status: 'APROVADO', statusDoPendente: 'DEVOLVIDO' })),
    ).toThrow(/em revisão/i);
  });

  it('publica o que estava em revisão', () => {
    expect(patchDeAprovacao(linha({ status: 'EM_REVISAO' }))).toEqual({
      status: 'APROVADO',
      comentarioRevisao: null,
    });
  });

  it('publica a edição pendente espalhando a ficha sobre as colunas', () => {
    const atual = linha({
      status: 'APROVADO',
      statusDoPendente: 'EM_REVISAO',
      rascunhoPendente: { titulo: 'Revisado', tempoMin: 12 },
    });

    expect(patchDeAprovacao(atual)).toEqual({
      titulo: 'Revisado',
      tempoMin: 12,
      status: 'APROVADO',
      statusDoPendente: null,
      comentarioRevisao: null,
      limparRascunho: true,
    });
  });
});

describe('patchDeDevolucao', () => {
  it('devolve o que nunca foi publicado', () => {
    expect(patchDeDevolucao(linha({ status: 'EM_REVISAO' }), 'Falta o preparo')).toEqual({
      status: 'DEVOLVIDO',
      comentarioRevisao: 'Falta o preparo',
    });
  });

  it('recusa a edição sem despublicar a versão no ar', () => {
    const atual = linha({ status: 'APROVADO', statusDoPendente: 'EM_REVISAO' });

    // O master recusou a edição, não a prática. Quem estava assistindo não
    // pode perder a aula porque o título novo ficou ruim.
    expect(patchDeDevolucao(atual, 'Título confuso')).toEqual({
      statusDoPendente: 'DEVOLVIDO',
      comentarioRevisao: 'Título confuso',
    });
  });
});

describe('nada tira do ar o que já está publicado', () => {
  // O F3.10 foi consertado para a edição, mas `revisao` e `devolucao`
  // continuavam podendo mexer no `status` da linha publicada. Com o app
  // filtrando `APROVADO`, isso é a prática sumindo no meio do dia.
  it('recusa mandar para revisão o que está aprovado e não tem edição', () => {
    const publicada = linha({ status: 'APROVADO' });

    expect(() => patchDeRevisao(publicada, 'Esta prática')).toThrow(
      /já está aprovad|não há mudança/i,
    );
  });

  it('recusa devolver o que está aprovado e não tem edição', () => {
    const publicada = linha({ status: 'APROVADO' });

    expect(() => patchDeDevolucao(publicada, 'Não gostei')).toThrow(/em revisão/i);
  });

  it('recusa devolver o que é rascunho', () => {
    expect(() => patchDeDevolucao(linha({ status: 'RASCUNHO' }), 'Não gostei')).toThrow(
      /em revisão/i,
    );
  });
});

describe('salvar sem mudar nada', () => {
  // A ficha do painel volta inteira a cada PUT. Se o texto é o mesmo, não houve
  // edição para o master revisar — e mandar a orientação para a fila só porque
  // alguém desmarcou "entra no rodízio" é recomeçar a aprovação à toa.
  const publicada = {
    status: 'APROVADO' as const,
    statusDoPendente: null,
    rascunhoPendente: null,
    titulo: 'Rotina da tarde',
    acoes: ['Caminhar', 'Respirar'],
    fisiologia: null,
  };

  it('não cria edição pendente quando a ficha é igual à publicada', () => {
    const patch = patchDeEdicao(publicada, {
      titulo: 'Rotina da tarde',
      acoes: ['Caminhar', 'Respirar'],
      fisiologia: null,
    });

    expect(patch.nasColunas).toBe(true);
    expect(patch.dados.statusDoPendente).toBeNull();
    expect(patch.dados.status).toBeUndefined();
  });

  it('cria edição pendente quando um item da lista muda', () => {
    const patch = patchDeEdicao(publicada, {
      titulo: 'Rotina da tarde',
      acoes: ['Caminhar', 'Alongar'],
      fisiologia: null,
    });

    expect(patch.nasColunas).toBe(false);
    expect(patch.dados.statusDoPendente).toBe('EM_REVISAO');
  });

  it('cria edição pendente quando o texto muda', () => {
    const patch = patchDeEdicao(publicada, {
      titulo: 'Rotina da noite',
      acoes: ['Caminhar', 'Respirar'],
      fisiologia: null,
    });

    expect(patch.nasColunas).toBe(false);
  });
});
