import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * "Baixar meus dados" (EU-05), pelo lado do navegador.
 *
 * O direito da LGPD só existe se o arquivo chegar na mão da pessoa. O que
 * estes testes guardam é a mecânica do download, que é onde ele falha em
 * silêncio: botão que não faz nada, ou arquivo vazio.
 */
const chamar = vi.fn();

vi.mock('./api.js', () => ({
  chamar: (caminho: string, opcoes?: unknown) => chamar(caminho, opcoes),
  ErroDaApi: class ErroDaApi extends Error {},
}));

import { baixarMeusDados } from './privacidade.js';

describe('baixarMeusDados (EU-05)', () => {
  let clicado: HTMLAnchorElement | null = null;
  let estavaNoDocumento = false;

  beforeEach(() => {
    clicado = null;
    estavaNoDocumento = false;
    chamar.mockReset().mockResolvedValue({ conta: { nome: 'Ana' } });

    // O jsdom não baixa nada; o que dá para provar é o que o app monta. A
    // âncora é pega no nascimento, e não no clique, para o teste poder olhar
    // para ela antes e depois.
    // Do protótipo, e não de `document`: o espão entra como propriedade do
    // próprio `document`, e um `bind` nele se enrolaria no espão anterior.
    const criarDeVerdade = Document.prototype.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      const elemento = criarDeVerdade(tag);
      if (tag === 'a') clicado = elemento as HTMLAnchorElement;
      return elemento;
    }) as typeof document.createElement);

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      // Lido aqui, e não depois: a âncora é retirada assim que o clique passa.
      estavaNoDocumento = clicado?.isConnected === true;
    });

    globalThis.URL.createObjectURL = vi.fn(() => 'blob:meus-dados');
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it('EU-05: o arquivo sai com nome de data e extensão .json', async () => {
    await baixarMeusDados();

    expect(clicado!.download).toMatch(/^meus-dados-life-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it('EU-05: a âncora está no documento na hora do clique', async () => {
    // Âncora solta não baixa no Firefox nem no WebView de alguns aparelhos: o
    // botão simplesmente não faz nada, e a pessoa fica sem o arquivo que a lei
    // lhe dá.
    await baixarMeusDados();

    expect(estavaNoDocumento).toBe(true);
  });

  it('EU-05: a âncora não fica para trás no documento', async () => {
    await baixarMeusDados();

    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('EU-05: o endereço do arquivo só é revogado depois do clique', async () => {
    // Revogar no mesmo instante do clique cancela o download que acabou de
    // começar, e o navegador salva um arquivo vazio ou nenhum.
    const revogar = vi.mocked(globalThis.URL.revokeObjectURL);

    await baixarMeusDados();
    expect(revogar).not.toHaveBeenCalled();

    await new Promise((segue) => setTimeout(segue, 0));
    expect(revogar).toHaveBeenCalledWith('blob:meus-dados');
  });
});
