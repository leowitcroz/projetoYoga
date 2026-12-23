<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Voltar
        </button>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <template v-else-if="ensino">
          <capa-de-receita :url="ensino.imagemUrl" categoria="chas" alta class="capa" />

          <h1 class="titulo">{{ ensino.titulo }}</h1>
          <p class="resumo">{{ ensino.resumo }}</p>
          <p class="tempo">{{ ensino.tempoLeituraMin }} min de leitura</p>

          <article class="leitura">
            <p v-for="(paragrafo, indice) in paragrafos" :key="indice">{{ paragrafo }}</p>
          </article>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CapaDeReceita from '@/components/CapaDeReceita.vue';
import { buscarEnsino, type Ensino } from '@/servicos/cozinha';

const rota = useRoute();
const router = useRouter();

const ensino = ref<Ensino | null>(null);
const carregando = ref(true);
const erro = ref('');

const paragrafos = computed(() =>
  (ensino.value?.conteudo ?? '')
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha !== ''),
);

onMounted(async () => {
  try {
    ensino.value = await buscarEnsino(String(rota.params.id));
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir';
  } finally {
    carregando.value = false;
  }
});
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(18px + var(--ion-safe-area-top, 0px)) 18px 18px;
}

.voltar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 14px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  cursor: pointer;
}

.capa {
  margin-bottom: 14px;
}

.titulo {
  margin: 0 0 4px;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  line-height: 1.2;
  color: var(--life-azul-profundo);
}

.resumo {
  margin: 0 0 4px;
  font-size: 0.92rem;
  color: var(--life-texto-medio);
}

.tempo {
  margin: 0 0 16px;
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.leitura {
  padding: 16px;
  background: var(--life-superficie);
  border-radius: var(--life-raio);
}

.leitura p {
  margin: 0 0 12px;
  font-size: 0.94rem;
  line-height: 1.7;
  color: var(--life-texto);
}

.leitura p:last-child {
  margin-bottom: 0;
}

.recado {
  padding: 40px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
