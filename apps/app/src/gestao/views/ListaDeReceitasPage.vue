<template>
  <MolduraDaGestao
    titulo="Receitas"
    subtitulo="Cada receita passa pelo master antes de aparecer na aba Cozinha dos alunos."
  >
    <template #acoes>
      <ion-button fill="clear" aria-label="Nova receita" @click="router.push(`${RAIZ}/nova`)">
        <ion-icon slot="icon-only" :icon="addOutline" />
      </ion-button>
    </template>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela
      v-else
      :colunas="COLUNAS"
      :linhas="linhas"
      vazio="Nenhuma receita cadastrada ainda. Comece pela primeira."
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
import { NOME_DO_STATUS } from '../servicos/conteudos';
import { listarReceitas, type ReceitaNaLista } from '../servicos/receitas';
import { situacaoDoConteudo } from './situacao';

const RAIZ = '/gestao/receitas';

const COLUNAS: ColunaDaLista[] = [
  { chave: 'titulo', rotulo: 'Receita', principal: true },
  { chave: 'categoria', rotulo: 'Categoria' },
  { chave: 'tempo', rotulo: 'Tempo' },
  { chave: 'autor', rotulo: 'Autor' },
  { chave: 'situacao', rotulo: 'Situação' },
];

const router = useRouter();
const { itens, carregando, erro } = usarLista<ReceitaNaLista>(listarReceitas);

const linhas = computed(() =>
  itens.value.map((receita) => ({
    id: receita.id,
    titulo: receita.titulo,
    categoria: receita.categoria?.nome ?? 'Sem categoria',
    tempo: `${receita.tempoMin} min`,
    autor: receita.autor?.nome ?? 'Sem autor registrado',
    situacao: situacaoDoConteudo(
      NOME_DO_STATUS[receita.status],
      receita.comentarioRevisao,
      receita.temEdicaoPendente && 'edição esperando revisão',
    ),
  })),
);

function abrir(linha: Record<string, unknown>): void {
  void router.push(`${RAIZ}/${String(linha.id)}`);
}
</script>
