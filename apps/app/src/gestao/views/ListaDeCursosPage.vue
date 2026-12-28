<template>
  <MolduraDaGestao
    titulo="Cursos"
    subtitulo="Cada curso passa pelo master antes de aparecer na aba Aprender dos alunos."
  >
    <template #acoes>
      <ion-button fill="clear" aria-label="Novo curso" @click="router.push(`${RAIZ}/novo`)">
        <ion-icon slot="icon-only" :icon="addOutline" />
      </ion-button>
    </template>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela
      v-else
      :colunas="COLUNAS"
      :linhas="linhas"
      vazio="Nenhum curso cadastrado ainda. Comece pelo primeiro."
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
import { listarCursos, type CursoNaLista } from '../servicos/cursos';
import { situacaoDoConteudo } from './situacao';

const RAIZ = '/gestao/cursos';

const COLUNAS: ColunaDaLista[] = [
  { chave: 'titulo', rotulo: 'Curso', principal: true },
  { chave: 'tema', rotulo: 'Tema' },
  { chave: 'aulas', rotulo: 'Aulas' },
  { chave: 'autor', rotulo: 'Autor' },
  { chave: 'situacao', rotulo: 'Situação' },
];

const router = useRouter();
const { itens, carregando, erro } = usarLista<CursoNaLista>(listarCursos);

const linhas = computed(() =>
  itens.value.map((curso) => ({
    id: curso.id,
    titulo: curso.titulo,
    tema: `${curso.tema} · nível ${curso.nivel}`,
    aulas: curso.aulas,
    autor: curso.autor?.nome ?? 'Sem autor registrado',
    situacao: situacaoDoConteudo(
      NOME_DO_STATUS[curso.status],
      curso.comentarioRevisao,
      curso.temEdicaoPendente && 'edição esperando revisão',
    ),
  })),
);

function abrir(linha: Record<string, unknown>): void {
  void router.push(`${RAIZ}/${String(linha.id)}`);
}
</script>
