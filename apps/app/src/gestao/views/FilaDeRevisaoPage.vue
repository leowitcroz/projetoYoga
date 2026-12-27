<template>
  <MolduraDaGestao titulo="Aguardando revisão" :subtitulo="subtitulo">
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro && fila.length === 0" class="gestao-erro">{{ erro }}</p>
    <div v-else-if="fila.length === 0" class="gestao-vazio" data-vazio>
      Nada esperando revisão no momento. A fila vazia é notícia boa.
    </div>

    <template v-else>
      <p v-if="erro" class="gestao-erro">{{ erro }}</p>
      <p v-if="recado" class="recado">{{ recado }}</p>

      <ul class="fila">
        <li v-for="item in fila" :key="`${item.tipo}-${item.id}`" class="gestao-cartao" data-linha>
          <span class="etiqueta">{{ NA_FILA[item.tipo].etiqueta }}</span>
          <strong class="titulo" data-principal>{{ item.titulo }}</strong>
          <span class="detalhe">
            {{ item.detalhe }}
            <template v-if="item.autor"> · {{ item.autor.nome }}</template>
          </span>

          <div class="acoes">
            <ion-button size="small" fill="clear" @click="verFicha(item)">Ver ficha</ion-button>
            <template v-if="revisa">
              <ion-button size="small" data-aprovar :disabled="trabalhando" @click="aprovar(item)">
                Aprovar
              </ion-button>
              <ion-button size="small" fill="outline" data-devolver @click="abrirDevolucao(item)">
                Devolver
              </ion-button>
            </template>
          </div>

          <div v-if="devolvendo === chaveDe(item)" class="devolucao">
            <CampoDeTexto
              v-model="comentario"
              rotulo="O que precisa mudar?"
              :linhas="3"
              :erro="erroDaDevolucao"
            />
            <div class="acoes">
              <ion-button
                size="small"
                data-confirmar-devolucao
                :disabled="trabalhando"
                @click="confirmarDevolucao(item)"
              >
                Devolver para quem escreveu
              </ion-button>
              <ion-button size="small" fill="clear" @click="fecharDevolucao()">Cancelar</ion-button>
            </div>
          </div>
        </li>
      </ul>
    </template>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import CampoDeTexto from '../componentes/CampoDeTexto.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import { usarLista } from '../carregamento';
import { podeRevisar } from '../rotas';
import {
  aprovarDaFila,
  devolverDaFila,
  listarFila,
  NA_FILA,
  type ItemDaFila,
} from '../servicos/fila';
import { sessao } from '@/servicos/sessao';

/**
 * A fila de revisão (F6.5.7, ADM-06).
 *
 * O professor também abre esta tela: ver o que ele mandou e onde isso parou
 * é metade do trabalho dele. O que ele não vê são os botões de aprovar e
 * devolver, que a API já recusaria.
 *
 * Aprovar e devolver tiram o item da lista aqui mesmo, sem buscar a fila de
 * novo. Numa conexão de celular, recarregar por item revisado é um tempo em
 * branco a cada toque — e a resposta do servidor já disse o que precisava.
 */
const router = useRouter();

const { itens: fila, carregando, erro } = usarLista<ItemDaFila>(listarFila);

const revisa = computed(() => podeRevisar(sessao.value?.usuario.papel));

const subtitulo = computed(() =>
  revisa.value
    ? 'O que os professores enviaram. Aprovar coloca no ar para os alunos; devolver manda de volta com o que precisa mudar.'
    : 'O que você enviou e ainda está com o master. Quando ele responder, a prática sai desta lista.',
);

/** Que cartão está com o campo de devolução aberto. */
const devolvendo = ref('');
const comentario = ref('');
const erroDaDevolucao = ref('');
const trabalhando = ref(false);
const recado = ref('');

function chaveDe(item: ItemDaFila): string {
  return `${item.tipo}-${item.id}`;
}

function verFicha(item: ItemDaFila): void {
  void router.push(`${NA_FILA[item.tipo].rota}/${item.id}`);
}

function abrirDevolucao(item: ItemDaFila): void {
  devolvendo.value = chaveDe(item);
  comentario.value = '';
  erroDaDevolucao.value = '';
}

function fecharDevolucao(): void {
  devolvendo.value = '';
  comentario.value = '';
  erroDaDevolucao.value = '';
}

/** Sai da lista sem nova busca: o servidor já confirmou. */
function tirarDaFila(item: ItemDaFila): void {
  fila.value = fila.value.filter((outro) => chaveDe(outro) !== chaveDe(item));
}

async function aprovar(item: ItemDaFila): Promise<void> {
  trabalhando.value = true;
  erro.value = '';
  try {
    await aprovarDaFila(item);
    tirarDaFila(item);
    recado.value = `${NA_FILA[item.tipo].etiqueta} aprovada. Já está no ar para os alunos.`;
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível aprovar';
  } finally {
    trabalhando.value = false;
  }
}

async function confirmarDevolucao(item: ItemDaFila): Promise<void> {
  if (comentario.value.trim() === '') {
    erroDaDevolucao.value = 'Escreva o que precisa mudar: é o que a pessoa vai ler.';
    return;
  }

  trabalhando.value = true;
  erro.value = '';
  try {
    await devolverDaFila(item, comentario.value.trim());
    tirarDaFila(item);
    fecharDevolucao();
    recado.value = `${NA_FILA[item.tipo].etiqueta} devolvida com o seu comentário.`;
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível devolver';
  } finally {
    trabalhando.value = false;
  }
}
</script>

<style scoped>
.fila {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.etiqueta {
  align-self: flex-start;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.titulo {
  margin-top: 6px;
  font-size: 0.95rem;
}

.detalhe {
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}

.devolucao {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--life-borda);
}

.recado {
  margin: 0 0 10px;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}
</style>
