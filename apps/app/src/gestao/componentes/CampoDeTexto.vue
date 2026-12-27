<template>
  <div class="campo">
    <label class="gestao-rotulo" :for="id">
      {{ rotulo }}
      <span v-if="obrigatorio" class="obrigatorio" aria-hidden="true">*</span>
    </label>

    <ion-textarea
      v-if="(linhas ?? 1) > 1"
      :id="id"
      class="gestao-campo"
      :rows="linhas"
      :value="modelValue"
      :aria-invalid="String(Boolean(erro))"
      :aria-describedby="erro ? `${id}-erro` : undefined"
      @ion-input="aoDigitar"
    />
    <ion-input
      v-else
      :id="id"
      class="gestao-campo"
      :value="modelValue"
      :aria-invalid="String(Boolean(erro))"
      :aria-describedby="erro ? `${id}-erro` : undefined"
      @ion-input="aoDigitar"
    />

    <p v-if="erro" :id="`${id}-erro`" class="gestao-erro" role="alert">{{ erro }}</p>
  </div>
</template>

<script setup lang="ts">
import { IonInput, IonTextarea } from '@ionic/vue';
import { useId } from 'vue';

/**
 * Um campo de ficha (F6.5.5).
 *
 * O `aria-invalid` e o `aria-describedby` não são enfeite: numa ficha de
 * quarenta campos, quem usa leitor de tela precisa saber qual deles está
 * errado sem percorrer a página inteira. O rótulo aponta para o campo pelo
 * `for`, que no celular é o que faz o toque no texto abrir o teclado.
 */
defineProps<{
  rotulo: string;
  modelValue: string;
  erro?: string;
  obrigatorio?: boolean;
  /** Mais de uma linha vira caixa de texto. */
  linhas?: number;
}>();

const emit = defineEmits<{ 'update:modelValue': [valor: string] }>();

const id = `campo-${useId()}`;

function aoDigitar(evento: Event) {
  const alvo = evento.target as { value?: string | null } | null;
  emit('update:modelValue', alvo?.value ?? '');
}
</script>

<style scoped>
.campo {
  margin-bottom: 14px;
}

.obrigatorio {
  color: var(--life-azul);
}
</style>
