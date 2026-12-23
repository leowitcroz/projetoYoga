/**
 * Arquivos de vídeo públicos para o player ter o que tocar em desenvolvimento.
 *
 * Até aqui nenhuma aula ou prática do seed tinha mídia, e por isso o player
 * nunca pôde ser exercitado: a tela caía sempre no aviso de "sem mídia".
 *
 * **Isto é material de teste, não conteúdo.** São trailers e animações livres
 * — não têm nada a ver com Yoga, e não servem para demonstrar o app ao Marcos.
 * O conteúdo de verdade entra pelo painel (F5.1b), com o provedor definitivo
 * (P-03).
 *
 * As URLs mais citadas para isso morreram: o bucket `gtv-videos-bucket` do
 * Google responde 403 e o `test-videos.co.uk` responde 404. Estas seis foram
 * conferidas respondendo **206 com `video/mp4`** em 23/12/2026, com pedido de
 * faixa — que é o que o player usa para buscar no meio do vídeo sem baixar
 * tudo. Se alguma cair, a tela mostra o aviso de falha e um botão de tentar
 * de novo; nenhuma delas é necessária para o app funcionar.
 *
 * Elas duram de 15 segundos a poucos minutos, enquanto o `duracaoMin` do
 * catálogo diz 12, 14, 20 minutos. A diferença é de propósito e ilustra por
 * que a duração real mora na linha de progresso: `duracaoMin` é o que o
 * professor digitou, e a regra dos 90% precisa do que o player mediu. De
 * quebra, dá para chegar ao fim de uma aula em desenvolvimento sem esperar
 * vinte minutos.
 */
export const VIDEOS_DE_TESTE = [
  'https://media.w3.org/2010/05/sintel/trailer.mp4',
  'https://media.w3.org/2010/05/bunny/trailer.mp4',
  'https://media.w3.org/2010/05/video/movie_300.mp4',
  'https://cdn.jsdelivr.net/gh/mediaelement/mediaelement-files/big_buck_bunny.mp4',
  'https://media.w3.org/2010/05/bunny/movie.mp4',
  'https://cdn.jsdelivr.net/gh/mediaelement/mediaelement-files/echo-hereweare.mp4',
] as const;

/**
 * Escolhe um vídeo de teste pela posição, dando a volta na lista.
 *
 * Pela posição, e não sorteado: o seed roda a cada partida da API, e um
 * sorteio trocaria o vídeo de cada aula a cada reinício — quem estivesse
 * testando a retomada veria o progresso apontar para outro filme.
 */
export function videoDeTeste(posicao: number): string {
  return VIDEOS_DE_TESTE[posicao % VIDEOS_DE_TESTE.length];
}
