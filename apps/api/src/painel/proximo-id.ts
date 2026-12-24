/**
 * O próximo id sequencial do acervo: `PRAT-019`, `REC-004`, `AYU-012`.
 *
 * Lê a lista inteira em vez de pegar "o maior em ordem alfabética" porque
 * ordem de texto não é ordem de número: um id escrito à mão como
 * `REC-FILA-2026` fica acima de `REC-018`, e lido com `Number()` virava `NaN`.
 * O gerador então devolvia `REC-NaN`, que colide com ele mesmo em toda nova
 * tentativa — o cadastro falhava sem dizer por quê.
 *
 * Quem chama passa os ids que já existem com aquele prefixo; são dezenas, não
 * milhões.
 */
export function proximoId(prefixo: string, existentes: string[]): string {
  const regra = new RegExp(`^${prefixo}(\\d+)$`);

  const maior = existentes.reduce((maximo, id) => {
    const achado = regra.exec(id);
    return achado ? Math.max(maximo, Number(achado[1])) : maximo;
  }, 0);

  return `${prefixo}${String(maior + 1).padStart(3, '0')}`;
}
