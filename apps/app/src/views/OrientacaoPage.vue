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

        <template v-else-if="orientacao">
          <capa-de-orientacao
            :url="orientacao.imagemUrl"
            :dosha="orientacao.dosha"
            alta
            class="capa"
          />

          <p class="dosha">{{ NOME_DO_DOSHA[orientacao.dosha] ?? orientacao.dosha }}</p>
          <h1 class="titulo">{{ orientacao.titulo }}</h1>
          <p class="resumo">{{ orientacao.resumo }}</p>

          <!--
            AYV-03 e seção 9: os dois blocos nunca se misturam. Num texto só, a
            leitura tradicional chegaria ao aluno com o mesmo peso da
            fisiologia, e é exatamente isso que o plano proíbe.
          -->
          <section class="bloco tradicao">
            <h2 class="bloco-titulo">
              <ion-icon :icon="flowerOutline" aria-hidden="true" />
              Visão Ayurvédica
            </h2>
            <p class="bloco-nota">Leitura tradicional, sem afirmação de causa.</p>
            <p class="bloco-texto">{{ orientacao.tradicao }}</p>
          </section>

          <section v-if="orientacao.fisiologia" class="bloco fisiologia">
            <h2 class="bloco-titulo">
              <ion-icon :icon="pulseOutline" aria-hidden="true" />
              Nutrição &amp; Fisiologia
            </h2>
            <p class="bloco-nota">O que se observa em estudos, não uma promessa individual.</p>
            <p class="bloco-texto">{{ orientacao.fisiologia }}</p>
          </section>

          <section v-if="orientacao.acoes.length" class="bloco acoes">
            <h2 class="bloco-titulo">
              <ion-icon :icon="checkmarkCircleOutline" aria-hidden="true" />
              Para aplicar hoje
            </h2>
            <ol class="lista">
              <li v-for="(acao, posicao) in orientacao.acoes" :key="posicao" class="acao">
                <span class="numero">{{ posicao + 1 }}</span>
                <span>{{ acao }}</span>
              </li>
            </ol>
          </section>

          <p class="rodape-nota">
            O Ayurveda é uma leitura tradicional, sem precisão numérica. Nada aqui substitui
            avaliação médica.
          </p>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  checkmarkCircleOutline,
  chevronBackOutline,
  flowerOutline,
  pulseOutline,
} from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CapaDeOrientacao from '@/components/CapaDeOrientacao.vue';
import { buscarOrientacao, NOME_DO_DOSHA, type Orientacao } from '@/servicos/ayurveda';

const rota = useRoute();
const router = useRouter();

const orientacao = ref<Orientacao | null>(null);
const carregando = ref(true);
const erro = ref('');

onMounted(async () => {
  try {
    orientacao.value = await buscarOrientacao(String(rota.params.id));
  } catch (problema) {
    erro.value =
      problema instanceof Error ? problema.message : 'Não foi possível abrir a orientação';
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
  margin-bottom: 16px;
}

.dosha {
  margin: 0 0 4px;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--life-verde-texto);
}

.titulo {
  margin: 0 0 8px;
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--life-azul-profundo);
}

.resumo {
  margin: 0 0 22px;
  font-size: 1rem;
  line-height: 1.55;
  color: var(--life-texto-medio);
}

.bloco {
  margin-bottom: 14px;
  padding: 16px 18px;
  border-radius: var(--life-raio);
}

.bloco.tradicao {
  background: var(--life-verde-suave);
}

.bloco.fisiologia {
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
}

.bloco.acoes {
  background: var(--life-cartao);
}

.bloco-titulo {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 2px;
  font-size: 1.02rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.bloco-titulo ion-icon {
  font-size: 1.1rem;
  color: var(--life-verde-texto);
}

.bloco-nota {
  margin: 0 0 10px;
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--life-texto-suave);
}

.bloco-texto {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--life-texto-medio);
}

.lista {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.acao {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 0.95rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.acao:last-child {
  margin-bottom: 0;
}

.numero {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.76rem;
  border-radius: 50%;
}

.rodape-nota {
  margin: 16px 2px 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--life-texto-suave);
}

.recado {
  margin: 20px 2px;
  font-size: 0.95rem;
  color: var(--life-texto-medio);
}
</style>
