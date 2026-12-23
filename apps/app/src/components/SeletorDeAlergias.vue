<template>
  <div class="seletor">
    <!--
      "Não tenho alergias" é uma resposta, não a ausência de uma: sem ela, a
      pessoa que não tem alergia nenhuma não teria como dizer isso, e o app
      ficaria perguntando para sempre.
    -->
    <button
      type="button"
      class="nenhuma"
      :class="{ ativa: nenhuma }"
      @click="marcarNenhuma"
    >
      <ion-icon :icon="nenhuma ? checkmarkCircle : ellipseOutline" />
      Não tenho alergias nem intolerâncias
    </button>

    <ul class="fichas">
      <li v-for="alergia in ALERGIAS" :key="alergia.valor">
        <button
          type="button"
          class="ficha"
          :class="{ ativa: escolhidas.includes(alergia.valor) }"
          @click="alternar(alergia.valor)"
        >
          {{ alergia.nome }}
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { checkmarkCircle, ellipseOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { ALERGIAS } from '@/servicos/cozinha';

const escolhidas = defineModel<string[]>({ required: true });

/**
 * "Nenhuma" e a lista são excludentes: marcar uma alergia desmarca o
 * "não tenho", e vice-versa. Os dois juntos seriam uma contradição que
 * alguém teria de desempatar mais tarde, no lugar errado.
 */
const nenhuma = computed(() => escolhidas.value.length === 0);

function marcarNenhuma() {
  escolhidas.value = [];
}

function alternar(valor: string) {
  escolhidas.value = escolhidas.value.includes(valor)
    ? escolhidas.value.filter((item) => item !== valor)
    : [...escolhidas.value, valor];
}
</script>

<style scoped>
.seletor {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.nenhuma {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 13px 16px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  color: var(--life-texto-medio);
  font-size: 0.9rem;
  text-align: left;
  cursor: pointer;
}

.nenhuma.ativa {
  background: var(--life-verde);
  border-color: transparent;
  color: #fff;
}

.fichas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ficha {
  padding: 10px 16px;
  background: var(--life-ficha);
  border: 0;
  border-radius: 999px;
  color: var(--life-azul-profundo);
  font-size: 0.85rem;
  cursor: pointer;
}

.ficha.ativa {
  background: var(--life-verde);
  color: #fff;
}
</style>
