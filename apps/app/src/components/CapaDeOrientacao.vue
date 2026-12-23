<template>
  <div class="orientacao-capa" :class="[`dosha-${dosha}`, { alta }]">
    <img v-if="url" :src="url" alt="" class="foto" @error="falhou = true" />
    <ion-icon v-else :icon="simbolo" class="simbolo" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { flameOutline, flowerOutline, leafOutline, waterOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';

const props = defineProps<{
  /** Foto da orientação. Vazia, ou que falhou ao carregar, vira capa desenhada. */
  url?: string | null;
  dosha: string;
  /** Capa grande, para o cartão principal e o detalhe. */
  alta?: boolean;
}>();

/**
 * Foto quebrada volta para a capa desenhada.
 *
 * Sem isto, o cartão principal da aba ficaria com o retângulo cinza do
 * navegador no lugar da imagem — e é o elemento maior da tela.
 */
const falhou = ref(false);
const url = computed(() => (falhou.value ? null : props.url));

/** Enquanto não há foto, cada dosha tem seu símbolo e seu par de cores. */
const SIMBOLO: Record<string, string> = {
  vata: flowerOutline,
  pitta: flameOutline,
  kapha: waterOutline,
  geral: leafOutline,
};

const simbolo = computed(() => SIMBOLO[props.dosha] ?? leafOutline);
const dosha = computed(() => (SIMBOLO[props.dosha] ? props.dosha : 'geral'));
</script>

<style scoped>
.orientacao-capa {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: var(--life-raio-pequeno);
  overflow: hidden;
}

.orientacao-capa.alta {
  aspect-ratio: 3 / 2;
  border-radius: var(--life-raio);
}

.foto {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.simbolo {
  font-size: 2.2rem;
  color: rgba(255, 255, 255, 0.92);
}

.orientacao-capa.alta .simbolo {
  font-size: 3rem;
}

/*
  As cores seguem as qualidades que a tradição descreve em cada doṣa: Vāta o
  ar, Pitta o fogo, Kapha a água. É decoração, não diagnóstico — por isso o
  símbolo vem acompanhado do nome escrito, nunca sozinho.
*/
.dosha-vata {
  background: linear-gradient(135deg, #6f7f93, #9db0c0);
}

.dosha-pitta {
  background: linear-gradient(135deg, #a8663f, #cf9566);
}

.dosha-kapha {
  background: linear-gradient(135deg, var(--life-azul), var(--life-azul-claro));
}

.dosha-geral {
  background: linear-gradient(135deg, var(--life-verde), var(--life-verde-claro));
}
</style>
