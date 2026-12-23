<template>
  <!--
    A marca no canto superior direito das telas de aba.

    `alt` vazio de propósito: a logo não informa nada que o título já não diga,
    e um leitor de tela anunciando "LIFE" antes de cada tela viraria ruído.
  -->
  <img :src="logo" alt="" class="marca-do-topo" />
</template>

<script setup lang="ts">
import logo from '@/assets/logo.png';
</script>

<style scoped>
.marca-do-topo {
  /* Não encolhe nem estica: quem cede espaço é o título, não a marca. */
  flex: 0 0 auto;
  width: 38px;
  /* Alinha o anel com a primeira linha do título, não com o topo do bloco. */
  margin-top: 3px;
  opacity: 0.85;
}
</style>
