import { chamar } from './api.js';

/** Os direitos do titular, dentro do app (EU-05). */

/**
 * Baixa o JSON com tudo o que é da pessoa.
 *
 * O arquivo é montado **aqui**, e não por um link direto para a rota: o
 * `window.open` não leva o cabeçalho `Authorization`, e a rota responderia
 * 401 — a pessoa receberia um arquivo de erro com cara de dado.
 */
export async function baixarMeusDados(): Promise<void> {
  const dados = await chamar<unknown>('/privacidade/meus-dados');

  const arquivo = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
  const endereco = URL.createObjectURL(arquivo);

  const link = document.createElement('a');
  link.href = endereco;
  link.download = `meus-dados-life-${new Date().toISOString().slice(0, 10)}.json`;

  /*
   * A âncora precisa estar no documento na hora do clique.
   *
   * Solta, ela baixa no Chrome e não faz nada no Firefox nem em parte dos
   * WebViews: o botão do direito da LGPD ficaria sem efeito, sem erro nenhum
   * na tela. Entra, clica e sai.
   */
  document.body.appendChild(link);
  link.click();
  link.remove();

  /*
   * O endereço só é revogado no próximo ciclo.
   *
   * Sem revogar, o arquivo fica na memória do navegador até a aba fechar;
   * revogando no mesmo instante do clique, o download que acabou de começar
   * perde a fonte e o navegador salva um arquivo vazio.
   */
  setTimeout(() => URL.revokeObjectURL(endereco), 0);
}

/**
 * Apaga os dados de saúde e revoga o consentimento.
 *
 * A conta continua existindo. O que muda é que o motor passa a recomendar em
 * modo conservador (MOT-12) — e a tela avisa isso **antes**, não depois.
 */
export function apagarDadosDeSaude(): Promise<void> {
  return chamar<void>('/privacidade/saude', { metodo: 'DELETE' });
}
