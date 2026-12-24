import { ref } from 'vue';
import type { PraticaRecomendada, ResultadoDia } from '@life/shared';
import { chamar } from './api.js';
import { checkin } from './checkin-do-dia.js';

/**
 * A prática que o motor recomendou para hoje.
 *
 * O app manda o check-in para a API e pergunta `GET /hoje`; quem decide é o
 * motor, no servidor. Aqui só guardamos o resultado para a tela mostrar.
 *
 * Os tipos vêm de `@life/shared`, que é de onde a API os devolve. Antes eram
 * escritos à mão aqui, com menos campos do que a resposta real: a tela não
 * tinha como saber que `aprendaHoje`, `descoberta` ou `perguntaPendente`
 * existiam, porque o tipo não os mencionava.
 */

export type { PraticaRecomendada, ResultadoDia };

export const recomendacao = ref<ResultadoDia | null>(null);
export const buscando = ref(false);
export const erroDaRecomendacao = ref('');

/** Envia o check-in do dia e traz a recomendação (CHK-01 + MOT-08). */
export async function pedirRecomendacao(): Promise<void> {
  buscando.value = true;
  erroDaRecomendacao.value = '';

  try {
    await chamar('/checkin', {
      metodo: 'PUT',
      corpo: {
        dia: checkin.dia,
        ...checkin.respostas,
        regiaoDaDor: checkin.localDaDor,
        tempo: checkin.tempo,
      },
    });

    recomendacao.value = await chamar<ResultadoDia>(`/hoje?dia=${encodeURIComponent(checkin.dia)}`);
  } catch (erro) {
    erroDaRecomendacao.value =
      erro instanceof Error ? erro.message : 'Não foi possível montar sua prática agora';
    recomendacao.value = null;
  } finally {
    buscando.value = false;
  }
}

/**
 * MOT-18 — responde a pergunta adaptativa e recebe a recomendação refeita.
 *
 * A API grava a resposta no check-in do dia e já devolve o resultado novo na
 * mesma chamada: por isso a tela não precisa pedir `/hoje` de novo, e a
 * pergunta não pisca entre a resposta e a prática trocada.
 */
export async function responderContexto(
  dia: string,
  refeicaoRecente: boolean,
): Promise<ResultadoDia> {
  const refeita = await chamar<ResultadoDia>('/checkin/contexto', {
    metodo: 'PUT',
    corpo: { dia, refeicaoRecente },
  });

  recomendacao.value = refeita;
  return refeita;
}

/** Quando a pessoa muda uma resposta, a recomendação anterior não vale mais. */
export function esquecerRecomendacao(): void {
  recomendacao.value = null;
  erroDaRecomendacao.value = '';
}
