/**
 * Versão do texto da política em vigor. Muda quando o texto mudar.
 *
 * Mora aqui, e não no `auth.service`, porque **dois lugares registram
 * consentimento**: o cadastro, que aceita, e a revogação de saúde (EU-05),
 * que recusa. Duas cópias desta data divergiriam em silêncio, e o PRIV-01
 * manda que o registro diga de qual versão se está falando.
 */
export const VERSAO_POLITICA = '2026-09-10';
