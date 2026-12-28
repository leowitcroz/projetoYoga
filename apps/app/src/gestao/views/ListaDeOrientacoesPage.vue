<template>
  <MolduraDaGestao
    titulo="Orientações"
    subtitulo="O que aparece na aba Ayurveda. Cada uma passa pelo master antes de entrar no rodízio."
  >
    <template #acoes>
      <ion-button fill="clear" aria-label="Nova orientação" @click="router.push(`${RAIZ}/nova`)">
        <ion-icon slot="icon-only" :icon="addOutline" />
      </ion-button>
    </template>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela
      v-else
      :colunas="COLUNAS"
      :linhas="linhas"
      vazio="Nenhuma orientação cadastrada ainda. Comece pela primeira."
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
import { DOSHAS, listarOrientacoes, type OrientacaoNaLista } from '../servicos/orientacoes';
import { situacaoDoConteudo } from './situacao';

const RAIZ = '/gestao/orientacoes';

const COLUNAS: ColunaDaLista[] = [
  { chave: 'titulo', rotulo: 'Orientação', principal: true },
  { chave: 'dosha', rotulo: 'Dosha' },
  { chave: 'autor', rotulo: 'Autor' },
  { chave: 'situacao', rotulo: 'Situação' },
];

const router = useRouter();
const { itens, carregando, erro } = usarLista<OrientacaoNaLista>(listarOrientacoes);

/** O serviço guarda o slug; quem lê a lista quer o nome. */
function nomeDoDosha(slug: string): string {
  return DOSHAS.find((opcao) => opcao.valor === slug)?.nome ?? slug;
}

const linhas = computed(() =>
  itens.value.map((orientacao) => ({
    id: orientacao.id,
    titulo: orientacao.titulo,
    dosha: nomeDoDosha(orientacao.dosha),
    autor: orientacao.autor?.nome ?? 'Sem autor registrado',
    situacao: situacaoDoConteudo(
      NOME_DO_STATUS[orientacao.status],
      orientacao.comentarioRevisao,
      orientacao.temEdicaoPendente && 'edição esperando revisão',
      !orientacao.ativo && 'fora do rodízio',
    ),
  })),
);

function abrir(linha: Record<string, unknown>): void {
  void router.push(`${RAIZ}/${String(linha.id)}`);
}
</script>
