<template>
  <MolduraDaGestao
    titulo="Trilhas"
    subtitulo="Uma trilha é um conjunto de práticas feitas para serem seguidas em ordem. Quem já começou uma recebe a aula seguinte com preferência na recomendação do dia."
  >
    <template #acoes>
      <ion-button fill="clear" aria-label="Nova trilha" @click="router.push(`${RAIZ}/nova`)">
        <ion-icon slot="icon-only" :icon="addOutline" />
      </ion-button>
    </template>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela
      v-else
      :colunas="COLUNAS"
      :linhas="linhas"
      vazio="Nenhuma trilha ainda. Crie a primeira e vá encaixando as práticas nela."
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
import { listarTrilhas, type TrilhaNaLista } from '../servicos/trilhas';

const RAIZ = '/gestao/trilhas';

const COLUNAS: ColunaDaLista[] = [
  { chave: 'nome', rotulo: 'Trilha', principal: true },
  { chave: 'aulas', rotulo: 'Aulas' },
  { chave: 'preRequisito', rotulo: 'Pré-requisito' },
  { chave: 'autor', rotulo: 'Autor' },
  { chave: 'pendencias', rotulo: 'Pendências' },
];

const router = useRouter();
const { itens, carregando, erro } = usarLista<TrilhaNaLista>(listarTrilhas);

const linhas = computed(() =>
  itens.value.map((trilha) => ({
    id: trilha.id,
    nome: trilha.nome,
    aulas: `${trilha.aulasCadastradas} de ${trilha.totalAulas}`,
    preRequisito: trilha.preRequisito?.nome ?? 'Abre sozinha',
    autor: trilha.autor?.nome ?? 'Sem autor registrado',
    pendencias: trilha.problemas?.length ? trilha.problemas.join(' · ') : 'Nenhuma',
  })),
);

function abrir(linha: Record<string, unknown>): void {
  void router.push(`${RAIZ}/${String(linha.id)}`);
}
</script>
