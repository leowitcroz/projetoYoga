<template>
  <div class="escala" role="group" :aria-label="rotulo">
    <span class="gestao-rotulo">{{ rotulo }}</span>
    <div class="niveis" :style="{ gridTemplateColumns: `repeat(${nomes.length}, 1fr)` }">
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
 * Uma escala em botões, um por nível (F6.5.8).
 *
 * No painel isto era `<input type="range">`. Num slider de poucas paradas o
 * dedo acerta o valor errado com facilidade, e a diferença entre "leve" e
 * "elevada" numa carga de pescoço é o SEG-001 recomendando ou não a prática
 * para quem tem hérnia cervical. Alvos separados não têm esse erro — e o
 * valor escolhido fica escrito, em vez de depender da posição do botão.
 *
 * **Quantos níveis não é escolha de estilo: é o que a API aceita.** Carga e
 * ayurveda vão de 0 a 3 (`@Max(3)` no `SegurancaDto`); característica e
 * objetivo vão de 0 a 5 (`@Max(5)` no `CaracteristicasDto`), e o motor conta
 * com esse teto — `score.ts` divide por 5, e o `DOMINANTE_A_PARTIR_DE` do
 * aprendizado é 4. Por isso a escala nasce dos rótulos que recebe, e não de
 * um número fixo: o componente desenha um botão por rótulo.
 */
const props = defineProps<{
  rotulo: string;
  modelValue: number;
  /** Um nome por nível, a começar do 0. Sem isto, vale a escala de carga. */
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
  gap: 4px;
  margin-top: 4px;
}

.nivel {
  padding: 8px 1px;
  min-height: 40px;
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
