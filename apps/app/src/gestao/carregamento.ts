import { onIonViewWillEnter } from '@ionic/vue';
import { onMounted, ref, type Ref } from 'vue';

/**
 * O carregamento de uma lista da gestão (F6.5.6).
 *
 * As sete listas fazem a mesma coisa: buscam, mostram "carregando", guardam
 * o erro em vez de deixar a tela em branco. No painel antigo isso estava
 * copiado sete vezes, e foi assim que uma das telas ficou sem o `finally` —
 * girando para sempre quando a API recusava.
 *
 * O recarregar ao voltar importa: a tela da gestão é página de pilha do
 * Ionic, que fica montada enquanto a pessoa abre a ficha e salva. Sem isto,
 * ela volta para uma lista que ainda mostra o título antigo. A primeira
 * entrada é pulada de propósito — o `onMounted` acabou de buscar.
 */
export interface ListaDaGestao<T> {
  itens: Ref<T[]>;
  carregando: Ref<boolean>;
  erro: Ref<string>;
  recarregar: () => Promise<void>;
}

export function usarLista<T>(buscar: () => Promise<T[]>): ListaDaGestao<T> {
  const itens = ref([]) as Ref<T[]>;
  const carregando = ref(true);
  const erro = ref('');

  async function recarregar(): Promise<void> {
    carregando.value = true;
    erro.value = '';
    try {
      itens.value = await buscar();
    } catch (problema) {
      erro.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
    } finally {
      carregando.value = false;
    }
  }

  let primeiraEntrada = true;

  onMounted(recarregar);

  onIonViewWillEnter(() => {
    if (primeiraEntrada) {
      primeiraEntrada = false;
      return;
    }
    void recarregar();
  });

  return { itens, carregando, erro, recarregar };
}
