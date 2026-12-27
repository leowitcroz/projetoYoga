<template>
  <section class="secao">
    <h2 class="cabecalho">{{ titulo }}</h2>
    <p v-if="ajuda" class="ajuda">{{ ajuda }}</p>
    <slot />
  </section>
</template>

<script setup lang="ts">
/**
 * Um grupo de campos da ficha (F6.5.5).
 *
 * No celular a ficha é uma coluna só, e sem estes cortes ela vira uma
 * parede de quarenta campos. O título é o que diz à pessoa onde ela está.
 */
defineProps<{ titulo: string; ajuda?: string }>();
</script>

<style scoped>
.secao {
  margin-bottom: 26px;
}

.cabecalho {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 600;
  color: var(--life-texto);
}

.ajuda {
  margin: 0 0 12px;
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}
</style>
