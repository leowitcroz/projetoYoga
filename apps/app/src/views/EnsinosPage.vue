<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Cozinha
        </button>

        <h1 class="titulo">Aprenda na cozinha</h1>
        <p class="subtitulo">Técnicas, ingredientes e rotina.</p>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <ul v-else class="lista">
          <li v-for="ensino in ensinos" :key="ensino.id">
            <button
              type="button"
              class="ensino"
              @click="router.push(`/tabs/cozinha/ensino/${ensino.id}`)"
            >
              <capa-de-receita :url="ensino.imagemUrl" categoria="chas" class="ensino-capa" />
              <span class="ensino-texto">
                <strong>{{ ensino.titulo }}</strong>
                <span class="detalhe">{{ ensino.resumo }}</span>
                <span class="tempo">{{ ensino.tempoLeituraMin }} min de leitura</span>
              </span>
            </button>
          </li>
        </ul>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import CapaDeReceita from '@/components/CapaDeReceita.vue';
import { listarEnsinos, type EnsinoDaLista } from '@/servicos/cozinha';

const router = useRouter();
const ensinos = ref<EnsinoDaLista[]>([]);
const carregando = ref(true);
const erro = ref('');

onMounted(async () => {
  try {
    ensinos.value = await listarEnsinos();
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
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
  margin-bottom: 12px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  cursor: pointer;
}

.titulo {
  margin: 0 0 2px;
  font-family: var(--life-serif);
  font-size: 1.6rem;
  color: var(--life-azul-profundo);
}

.subtitulo {
  margin: 0 0 18px;
  font-size: 0.88rem;
  color: var(--life-texto-medio);
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ensino {
  width: 100%;
  display: flex;
  gap: 12px;
  padding: 10px;
  background: var(--life-cartao);
  border: 0;
  border-radius: var(--life-raio);
  text-align: left;
  cursor: pointer;
}

.ensino-capa {
  flex: none;
  width: 96px;
}

.ensino-texto {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.ensino-texto strong {
  font-size: 0.95rem;
  color: var(--life-texto);
}

.detalhe {
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--life-texto-medio);
}

.tempo {
  font-size: 0.76rem;
  color: var(--life-texto-suave);
}

.recado {
  padding: 32px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
