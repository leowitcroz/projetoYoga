<template>
  <div class="player">
    <!--
      Falha de mídia não deixa um retângulo preto no maior elemento da tela:
      mostra o que houve e um caminho de volta.
    -->
    <div v-if="falhou" class="aviso">
      <ion-icon :icon="cloudOfflineOutline" class="simbolo" aria-hidden="true" />
      <p class="frase">Não conseguimos carregar este vídeo agora.</p>
      <button type="button" class="tentar" @click="tentarDeNovo">Tentar de novo</button>
    </div>

    <motor-de-video-direto
      v-else-if="provedor === 'direto' && fonte"
      :key="tentativa"
      ref="motor"
      :url="fonte"
      :titulo="titulo"
      :poster="poster"
      :retomar-em="retomarEm"
      @progresso="(dados) => emitir('progresso', dados)"
      @tocou="emitir('tocou')"
      @parou="(dados) => emitir('parou', dados)"
      @fim="emitir('fim')"
      @falhou="falhou = true"
    />

    <motor-de-video-youtube
      v-else-if="provedor === 'youtube' && fonte"
      :key="tentativa"
      ref="motor"
      :id-do-video="fonte"
      :titulo="titulo"
      :retomar-em="retomarEm"
      @progresso="(dados) => emitir('progresso', dados)"
      @tocou="emitir('tocou')"
      @parou="(dados) => emitir('parou', dados)"
      @fim="emitir('fim')"
      @falhou="falhou = true"
    />

    <!-- Sem mídia cadastrada não é erro: é conteúdo que ainda não chegou. -->
    <div v-else class="aviso">
      <ion-icon :icon="videocamOffOutline" class="simbolo" aria-hidden="true" />
      <p class="frase">Esta aula ainda não tem vídeo publicado.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { cloudOfflineOutline, videocamOffOutline } from 'ionicons/icons';
import { ref, watch } from 'vue';
import MotorDeVideoDireto from './MotorDeVideoDireto.vue';
import MotorDeVideoYoutube from './MotorDeVideoYoutube.vue';

const props = defineProps<{
  /** `direto` para arquivo nosso, `youtube` para o embed. */
  provedor?: string | null;
  /** URL em `direto`, identificador em `youtube`. */
  fonte?: string | null;
  titulo: string;
  poster?: string | null;
  retomarEm?: number;
}>();

const emitir = defineEmits<{
  progresso: [{ segundos: number; duracao: number }];
  tocou: [];
  parou: [{ segundos: number; duracao: number }];
  fim: [];
}>();

const falhou = ref(false);
/**
 * Muda a cada tentativa para forçar um motor novo.
 *
 * Remontar é o que faz o navegador buscar o arquivo de novo: um `<video>` que
 * já falhou não tenta sozinho só porque mandamos tocar.
 */
const tentativa = ref(0);
const motor = ref<{
  posicaoAtual: () => { segundos: number; duracao: number };
  pausar: () => void;
} | null>(null);

function tentarDeNovo() {
  falhou.value = false;
  tentativa.value += 1;
}

// Trocar de aula sem sair da tela precisa limpar a falha anterior, senão a
// aula seguinte abre já mostrando o erro da aula de antes.
watch(
  () => [props.fonte, props.provedor],
  () => {
    falhou.value = false;
  },
);

defineExpose({
  posicaoAtual: () => motor.value?.posicaoAtual() ?? { segundos: 0, duracao: 0 },
  pausar: () => motor.value?.pausar(),
});
</script>

<style scoped>
.player {
  width: 100%;
}

.aviso {
  display: grid;
  place-items: center;
  gap: 8px;
  width: 100%;
  aspect-ratio: 16 / 9;
  padding: 16px;
  box-sizing: border-box;
  text-align: center;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
}

.simbolo {
  font-size: 2rem;
  color: var(--life-texto-suave);
}

.frase {
  margin: 0;
  font-size: 0.88rem;
  color: var(--life-texto-suave);
}

.tentar {
  padding: 8px 18px;
  background: var(--life-verde);
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
