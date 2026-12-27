<template>
  <div class="escala" role="group" :aria-label="rotulo">
    <span class="gestao-rotulo">{{ rotulo }}</span>
    <div class="niveis">
      <button
        v-for="(nome, nivel) in nomes"
        :key="nivel"
        type="button"
        class="nivel"
        :class="{ escolhido: modelValue === nivel }"
        :aria-pressed="modelValue === nivel"
        @click="emit('update:modelValue', nivel)"
      >
        {{ nome }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/**
 * Uma escala de 0 a 3, em quatro botões (F6.5.8).
 *
 * No painel isto era `<input type="range">`. Num slider de quatro paradas o
 * dedo acerta o valor errado com facilidade, e a diferença entre "leve" e
 * "elevada" numa carga de pescoço é o SEG-001 recomendando ou não a prática
 * para quem tem hérnia cervical. Quatro alvos separados não têm esse erro —
 * e o valor escolhido fica escrito, em vez de depender da posição do botão.
 */
const props = defineProps<{
  rotulo: string;
  modelValue: number;
  /** Os quatro nomes, do 0 ao 3. Sem isto, vale a escala de carga. */
  rotulos?: string[];
}>();

const emit = defineEmits<{ 'update:modelValue': [nivel: number] }>();

const PADRAO = ['Nenhuma', 'Leve', 'Moderada', 'Elevada'];

const nomes = computed(() => props.rotulos ?? PADRAO);
</script>

<style scoped>
.escala {
  margin-bottom: 12px;
}

.niveis {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  margin-top: 4px;
}

.nivel {
  padding: 8px 2px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-superficie);
  color: var(--life-texto-suave);
  font-size: 0.76rem;
  cursor: pointer;
}

.nivel.escolhido {
  border-color: var(--life-verde);
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
  font-weight: 600;
}
</style>
