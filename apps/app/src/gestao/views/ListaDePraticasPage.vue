<template>
  <MolduraDaGestao
    titulo="Práticas"
    subtitulo="Cada prática precisa da ficha preenchida para o motor saber quando recomendá-la."
  >
    <template #acoes>
      <ion-button fill="clear" aria-label="Nova prática" @click="router.push(`${RAIZ}/nova`)">
        <ion-icon slot="icon-only" :icon="addOutline" />
      </ion-button>
    </template>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela
      v-else
      :colunas="COLUNAS"
      :linhas="linhas"
      vazio="Nenhuma prática cadastrada ainda. Comece pela primeira."
      @abrir="abrir"
    />
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton, IonIcon } from '@ionic/vue';
import { addOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import ListaOuTabela, { type ColunaDaLista } from '../componentes/ListaOuTabela.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import { usarLista } from '../carregamento';
import { listarConteudos, NOME_DO_STATUS, type ConteudoNaLista } from '../servicos/conteudos';
import { situacaoDoConteudo } from './situacao';

const RAIZ = '/gestao/praticas';

const COLUNAS: ColunaDaLista[] = [
  { chave: 'titulo', rotulo: 'Prática', principal: true },
  { chave: 'modalidade', rotulo: 'Modalidade' },
  { chave: 'duracao', rotulo: 'Duração' },
  { chave: 'autor', rotulo: 'Autor' },
  { chave: 'situacao', rotulo: 'Situação' },
];

const router = useRouter();
const { itens, carregando, erro } = usarLista<ConteudoNaLista>(listarConteudos);

const linhas = computed(() =>
  itens.value.map((pratica) => ({
    id: pratica.id,
    titulo: pratica.titulo,
    modalidade: pratica.modalidade,
    duracao: `${pratica.duracaoMin} min`,
    autor: pratica.autor?.nome ?? 'Sem autor registrado',
    situacao: situacaoDoConteudo(NOME_DO_STATUS[pratica.status], pratica.comentarioRevisao),
  })),
);

function abrir(linha: Record<string, unknown>): void {
  void router.push(`${RAIZ}/${String(linha.id)}`);
}
</script>
