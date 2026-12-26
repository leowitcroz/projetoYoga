<template>
  <ion-page>
    <!--
      O `ion-tabs` do Ionic é `position: absolute` com `height: 100%`, e por
      isso cobria a tela inteira, assinatura incluída. Em vez de disputar essa
      regra na folha de estilo, ele ganha uma moldura: o absoluto dele passa a
      medir contra ela, e a moldura divide a altura com a assinatura.
    -->
    <div class="moldura" :data-layout="telaLarga ? 'lateral' : undefined">
      <ion-tabs>
        <ion-router-outlet></ion-router-outlet>

        <ion-tab-bar slot="bottom">
          <ion-tab-button
            v-for="tab in tabs"
            :key="tab.path"
            :tab="tab.path"
            :href="`/tabs/${tab.path}`"
          >
            <ion-icon aria-hidden="true" :icon="tab.icon" />
            <ion-label>{{ tab.label }}</ion-label>
          </ion-tab-button>
        </ion-tab-bar>
      </ion-tabs>
    </div>

    <!--
      A assinatura fica presa embaixo de tudo, abaixo da navegação, e não no
      fim do conteúdo de cada tela: antes ela só aparecia para quem rolasse a
      página até o fim, e em tela curta nunca aparecia.

      Ela é irmã do `ion-tabs`, não filha: dentro dele, o conteúdo da tela
      passava por cima do texto, porque o `ion-router-outlet` cobre o `ion-tabs`
      inteiro.
    -->
    <footer class="assinatura">
      <img :src="lotus" alt="" class="lotus" />
      <p class="lema">Prática · Conhecimento · Equilíbrio para a vida</p>
    </footer>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonTabBar,
  IonTabButton,
  IonTabs,
  IonLabel,
  IonIcon,
  IonPage,
  IonRouterOutlet,
} from '@ionic/vue';
import {
  bookOutline,
  flowerOutline,
  homeOutline,
  leafOutline,
  personOutline,
  restaurantOutline,
} from 'ionicons/icons';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import lotus from '@/assets/lotus.png';

/*
 * A partir daqui a navegação vira coluna lateral (F5.7).
 *
 * 1024px é onde cabem, lado a lado, a coluna de leitura do app e um menu com
 * rótulo legível. Abaixo disso a barra de seis abas no rodapé continua sendo
 * a melhor forma: é o alcance do polegar.
 *
 * A largura é lida do `window` e não de uma media query em CSS porque a
 * estrutura muda, não só o estilo: o `ion-tab-bar` precisa saber que está numa
 * coluna. E é acompanhada no `resize` porque no navegador a janela muda de
 * tamanho sem recarregar a página.
 */
const LARGURA_DA_COLUNA_LATERAL = 1024;

const largura = ref(window.innerWidth);
const telaLarga = computed(() => largura.value >= LARGURA_DA_COLUNA_LATERAL);

function medir() {
  largura.value = window.innerWidth;
}

onMounted(() => window.addEventListener('resize', medir));
onBeforeUnmount(() => window.removeEventListener('resize', medir));

const tabs = [
  { path: 'hoje', label: 'Hoje', icon: homeOutline },
  { path: 'praticar', label: 'Praticar', icon: flowerOutline },
  { path: 'aprender', label: 'Aprender', icon: bookOutline },
  { path: 'ayurveda', label: 'Ayurveda', icon: leafOutline },
  { path: 'cozinha', label: 'Cozinha', icon: restaurantOutline },
  { path: 'eu', label: 'Eu', icon: personOutline },
];
</script>

<style scoped>
/* A moldura é quem ocupa o espaço; o `ion-tabs` se estica dentro dela. */
.moldura {
  position: relative;
  flex: 1;
  min-height: 0;
}

/*
 * Em tela larga a barra sai do rodapé e vira a coluna da esquerda.
 *
 * O `ion-tabs` posiciona a barra e o conteúdo com `absolute`; aqui os dois
 * trocam de lugar: a barra ocupa a faixa da esquerda em coluna, e o conteúdo
 * começa depois dela.
 */
.moldura[data-layout='lateral'] ion-tab-bar {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--life-coluna-lateral);
  height: auto;
  flex-direction: column;
  justify-content: flex-start;
  gap: 4px;
  padding-top: 18px;
  border-top: 0;
  border-right: 1px solid var(--life-borda);
}

/*
 * `height: auto` e o que faz as seis abas aparecerem.
 *
 * A folha do Ionic da `height: 100%` ao `ion-tab-button`, porque no rodape o
 * botao tem a altura da barra. Virada em coluna, essa mesma regra dava a
 * coluna inteira a cada aba: as seis empilhavam em mais de 4000px e so a
 * primeira cabia na tela. O `min-height` nao anula um `height` — por isso a
 * altura volta a ser a do conteudo, com um piso de alvo de toque.
 */
.moldura[data-layout='lateral'] ion-tab-button {
  flex: 0 0 auto;
  width: 100%;
  height: auto;
  min-height: 48px;
  --padding-top: 8px;
  --padding-bottom: 8px;
  --padding-start: 18px;
  font-size: 0.78rem;
}

.moldura[data-layout='lateral'] ion-router-outlet {
  left: var(--life-coluna-lateral);
}

.moldura[data-layout='lateral'] + .assinatura {
  padding-left: var(--life-coluna-lateral);
}

/* A barra segue a paleta da marca: fundo claro e o item atual em verde. */
ion-tab-bar {
  --background: var(--life-superficie);
  --color: var(--life-texto-suave);
  --color-selected: var(--life-verde);
  border-top: 1px solid var(--life-borda);
}

ion-tab-button {
  --padding-top: 7px;
  --padding-bottom: 5px;
  font-size: 0.7rem;
}

.assinatura {
  /* Não encolhe: tem a altura do que carrega. */
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 9px 16px calc(9px + var(--ion-safe-area-bottom, 0px));
  background: var(--life-fundo);
  border-top: 1px solid var(--life-borda);
}

.lotus {
  width: 24px;
  opacity: 0.55;
}

.lema {
  margin: 0;
  font-size: 0.6rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
