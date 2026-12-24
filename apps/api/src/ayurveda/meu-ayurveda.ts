import { elegerDosha } from '@life/motor';

/**
 * "Meu Ayurveda" (AYV-01), a parte pura.
 *
 * Duas leituras que a Matriz separa e a tela não pode juntar:
 *
 *  - **prakṛti** é a constituição declarada no passo 4 do cadastro. Não muda
 *    com o dia, e quem pulou o passo não tem — inventar uma a partir dos
 *    sinais de hoje seria dizer à pessoa quem ela é com base em uma semana
 *    ruim;
 *  - **tendência** é o dosha que os sinais de hoje apontam, com os sinais à
 *    vista. É o que pode mudar, e por isso vem sempre acompanhado de quantos
 *    sinais a sustentam.
 *
 * AYU-001 manda "evitar precisão matemática falsa": a contagem é inteira, e
 * não há porcentagem nenhuma a devolver.
 */
export interface MeuAyurveda {
  prakriti: string | null;
  tendencia: { dosha: string; sinais: string[] } | null;
  /** AYV-02 — já respondeu o check-in desta semana? */
  respondidoNaSemana: boolean;
}

export function montarMeuAyurveda(dados: {
  constituicao: string | null;
  sinais: { dosha: string; sinais: string[] }[];
  respondidoNaSemana: boolean;
}): MeuAyurveda {
  const comSinais = dados.sinais.filter((grupo) => grupo.sinais.length > 0);

  return {
    prakriti: dados.constituicao,
    // O desempate é o do motor, e não um segundo critério escrito aqui: a
    // tela precisa dizer a mesma coisa que a recomendação do dia.
    tendencia:
      comSinais.length > 0 ? elegerDosha(comSinais, dados.constituicao ?? undefined) : null,
    respondidoNaSemana: dados.respondidoNaSemana,
  };
}
