<template>
  <div class="capa" :class="[`tom-${tom}`, { alta }]">
    <img v-if="url" :src="url" alt="" class="foto" />
    <ion-icon v-else :icon="icone" class="simbolo" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import {
  cafeOutline,
  iceCreamOutline,
  leafOutline,
  nutritionOutline,
  restaurantOutline,
  waterOutline,
} from 'ionicons/icons';
import { computed } from 'vue';
import { tomDaCategoria } from '@/servicos/cozinha';

const props = defineProps<{
  /** Foto da receita. Vazia = capa desenhada pela categoria. */
  url?: string | null;
  categoria: string;
  /** Capa grande, para o detalhe e os destaques. */
  alta?: boolean;
}>();

/** Enquanto não há foto, cada categoria tem seu símbolo. */
const SIMBOLO: Record<string, string> = {
  'cafe-da-manha': cafeOutline,
  refeicoes: restaurantOutline,
  lanches: nutritionOutline,
  bebidas: waterOutline,
  chas: leafOutline,
  doces: iceCreamOutline,
};

const icone = computed(() => SIMBOLO[props.categoria] ?? restaurantOutline);
const tom = computed(() => tomDaCategoria(props.categoria));
</script>

<style scoped>
.capa {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: var(--life-raio-pequeno);
  overflow: hidden;
}

.capa.alta {
  aspect-ratio: 16 / 9;
  border-radius: var(--life-raio);
}

.foto {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.simbolo {
  font-size: 1.9rem;
  color: rgba(255, 255, 255, 0.92);
}

.capa.alta .simbolo {
  font-size: 2.6rem;
}

/* Os mesmos tons da grade de categorias, em versão cheia. */
.tom-creme {
  background: linear-gradient(135deg, #b89a6e, #d8c4a0);
}

.tom-verde {
  background: linear-gradient(135deg, var(--life-verde), var(--life-verde-claro));
}

.tom-rosa {
  background: linear-gradient(135deg, #9c5f6e, #c08a94);
}

.tom-azul {
  background: linear-gradient(135deg, var(--life-azul), var(--life-azul-claro));
}
</style>
