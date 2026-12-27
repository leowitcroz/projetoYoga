<template>
  <MolduraDaGestao titulo="Cozinha" :subtitulo="SUBTITULO">
    <ion-segment v-model="aba" class="abas">
      <ion-segment-button v-for="grupo in GRUPOS" :key="grupo.tipo" :value="grupo.tipo">
        <ion-label>{{ grupo.titulo }}</ion-label>
      </ion-segment-button>
    </ion-segment>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela v-else :colunas="COLUNAS" :linhas="linhas" :vazio="vazio" />
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonLabel, IonSegment, IonSegmentButton } from '@ionic/vue';
import { computed, ref, watch } from 'vue';

import ListaOuTabela, { type ColunaDaLista } from '../componentes/ListaOuTabela.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import { usarLista } from '../carregamento';
import { listarTermos, type TermoDaCozinha, type Vocabulario } from '../servicos/cozinha';

/**
 * Categorias e objetivos da Cozinha (F6.5.6, COZ-04).
 *
 * São dois vocabulários pequenos, e no painel antigo vinham empilhados na
 * mesma rolagem. No celular isso vira uma tela longa onde a segunda lista
 * mora fora do primeiro olhar, então aqui eles são duas abas.
 *
 * Esta tarefa só mostra. Criar, renomear, reordenar e desativar chegam na
 * F6.5.12, junto dos pesos do motor.
 */
const SUBTITULO =
  'Os filtros que o aluno vê na aba Cozinha. O endereço de cada um nasce do nome, então renomear muda o filtro no app.';

const GRUPOS = [
  {
    tipo: 'categorias' as const,
    titulo: 'Categorias',
    vazio: 'Nenhuma categoria cadastrada. O app fica sem esse filtro até a primeira.',
  },
  {
    tipo: 'objetivos' as const,
    titulo: 'Objetivos',
    vazio: 'Nenhum objetivo cadastrado. O app fica sem esse filtro até o primeiro.',
  },
];

const COLUNAS: ColunaDaLista[] = [
  { chave: 'nome', rotulo: 'Nome', principal: true },
  { chave: 'endereco', rotulo: 'Endereço' },
  { chave: 'ordem', rotulo: 'Ordem' },
  { chave: 'receitas', rotulo: 'Receitas' },
];

const aba = ref<Vocabulario>('categorias');

const { itens, carregando, erro, recarregar } = usarLista<TermoDaCozinha>(() =>
  listarTermos(aba.value),
);

watch(aba, () => void recarregar());

const linhas = computed(() =>
  itens.value.map((termo) => ({
    id: termo.id,
    nome: termo.ativo === false ? `${termo.nome} (desativado)` : termo.nome,
    endereco: termo.slug,
    ordem: termo.ordem,
    receitas: termo._count.receitas,
  })),
);

const vazio = computed(
  () => GRUPOS.find((opcao) => opcao.tipo === aba.value)?.vazio ?? 'Nada cadastrado ainda.',
);
</script>

<style scoped>
.abas {
  margin-bottom: 14px;
  --background: transparent;
}
</style>
