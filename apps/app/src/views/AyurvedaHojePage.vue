<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <!-- A marca d'água do anel saiu daqui: a logo agora assina o canto em
             tamanho de ver, e as duas no mesmo lugar ficavam uma sobre a outra. -->
        <header class="topo topo-com-marca">
          <div>
            <h1 class="titulo">Ayurveda hoje</h1>
            <p class="subtitulo">
              Uma orientação para seu dia, de acordo com o seu perfil e o momento atual.
            </p>
          </div>
          <marca-do-topo />
        </header>

        <!-- Esqueleto com a forma do que vem: a tela não salta quando chega. -->
        <template v-if="carregando">
          <div class="cartao" aria-hidden="true">
            <div class="esqueleto capa-vazia"></div>
            <div class="cartao-texto">
              <div class="esqueleto linha larga"></div>
              <div class="esqueleto linha"></div>
              <div class="esqueleto linha curta"></div>
              <div class="esqueleto botao-vazio"></div>
            </div>
          </div>
          <div class="dica" aria-hidden="true">
            <div class="esqueleto selo-vazio"></div>
            <div class="dica-texto">
              <div class="esqueleto linha curta"></div>
              <div class="esqueleto linha"></div>
            </div>
          </div>
          <p class="aviso-leitor">Carregando a orientação de hoje.</p>
        </template>

        <template v-else-if="erro">
          <p class="recado">{{ erro }}</p>
          <button type="button" class="tentar" @click="carregar">Tentar de novo</button>
        </template>

        <template v-else>
          <!-- AYV-03: a orientação do dia, a mesma durante o dia inteiro. -->
          <article v-if="hoje?.orientacao" class="cartao">
            <capa-de-orientacao
              :url="hoje.orientacao.imagemUrl"
              :dosha="hoje.orientacao.dosha"
              alta
              class="capa"
            />

            <div class="cartao-texto">
              <h2 class="cartao-titulo">{{ hoje.orientacao.titulo }}</h2>
              <p class="cartao-resumo">{{ hoje.orientacao.resumo }}</p>

              <button type="button" class="entender" @click="abrirOrientacao">
                Entenda por quê
                <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
              </button>
            </div>
          </article>

          <article v-if="hoje?.dica" class="dica">
            <span class="selo" aria-hidden="true">
              <ion-icon :icon="iconeDaDica" />
            </span>
            <div class="dica-texto">
              <h2 class="dica-titulo">Dica rápida</h2>
              <p class="dica-frase">{{ hoje.dica.texto }}</p>
            </div>
          </article>

          <!--
            Quem pulou o passo 4 do cadastro recebe o conteúdo geral, e fica
            sabendo que existe uma leitura mais próxima — sem que a aba vire
            uma cobrança para quem não quer responder.
          -->
          <p v-if="!hoje?.dosha" class="sem-perfil">
            Estas são orientações gerais. Se você responder sobre a sua constituição no perfil, a
            leitura de cada dia passa a considerá-la.
          </p>
          <p v-else class="origem">
            Leitura orientada pelo seu perfil: {{ NOME_DO_DOSHA[hoje.dosha] ?? hoje.dosha }}.
          </p>

          <!-- AYV-01 e AYV-02: o perfil ayurvédico e o check-in da semana
               moram a um toque da leitura do dia. -->
          <button
            type="button"
            class="atalho"
            data-acao="meu-ayurveda"
            @click="router.push('/tabs/ayurveda/meu')"
          >
            Meu Ayurveda
            <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
          </button>

          <p class="rodape-nota">
            O Ayurveda é uma leitura tradicional. Nada aqui substitui avaliação médica.
          </p>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  arrowForwardOutline,
  bedOutline,
  cafeOutline,
  flameOutline,
  flowerOutline,
  heartOutline,
  leafOutline,
  moonOutline,
  nutritionOutline,
  restaurantOutline,
  sunnyOutline,
  timeOutline,
  walkOutline,
  waterOutline,
} from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import CapaDeOrientacao from '@/components/CapaDeOrientacao.vue';
import MarcaDoTopo from '@/components/MarcaDoTopo.vue';
import { buscarAyurvedaHoje, NOME_DO_DOSHA, type AyurvedaHoje } from '@/servicos/ayurveda';

const router = useRouter();

const hoje = ref<AyurvedaHoje | null>(null);
const carregando = ref(true);
const erro = ref('');

/**
 * Os ícones que uma dica pode usar.
 *
 * Fechada de propósito: o banco guarda o nome, o app importa só o que desenha,
 * e nome solto não vira ícone quebrado na tela.
 */
const ICONES: Record<string, string> = {
  'bed-outline': bedOutline,
  'cafe-outline': cafeOutline,
  'flame-outline': flameOutline,
  'flower-outline': flowerOutline,
  'heart-outline': heartOutline,
  'leaf-outline': leafOutline,
  'moon-outline': moonOutline,
  'nutrition-outline': nutritionOutline,
  'restaurant-outline': restaurantOutline,
  'sunny-outline': sunnyOutline,
  'time-outline': timeOutline,
  'walk-outline': walkOutline,
  'water-outline': waterOutline,
};

const iconeDaDica = computed(() => {
  const nome = hoje.value?.dica?.icone;
  return (nome && ICONES[nome]) || leafOutline;
});

onMounted(carregar);

async function carregar() {
  carregando.value = true;
  erro.value = '';
  try {
    hoje.value = await buscarAyurvedaHoje();
  } catch (problema) {
    erro.value =
      problema instanceof Error ? problema.message : 'Não foi possível abrir o Ayurveda de hoje';
  } finally {
    carregando.value = false;
  }
}

function abrirOrientacao() {
  if (hoje.value?.orientacao) {
    router.push(`/tabs/ayurveda/orientacao/${hoje.value.orientacao.id}`);
  }
}
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(22px + var(--ion-safe-area-top, 0px)) 18px 18px;
}

.topo {
  margin-bottom: 18px;
}

.titulo {
  margin: 0 0 6px;
  font-family: var(--life-fonte-titulo, inherit);
  font-size: 1.85rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.subtitulo {
  margin: 0;
  max-width: 30rem;
  font-size: 0.97rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

/* ------------------------------------------------ orientação do dia */

.cartao {
  margin-bottom: 14px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  overflow: hidden;
}

.capa {
  border-radius: 0;
}

.cartao-texto {
  padding: 16px 18px 18px;
}

.cartao-titulo {
  margin: 0 0 8px;
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.cartao-resumo {
  margin: 0 0 18px;
  font-size: 0.97rem;
  line-height: 1.55;
  color: var(--life-texto-medio);
}

.entender {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 15px 18px;
  background: var(--life-verde);
  color: #fff;
  font: inherit;
  font-size: 1rem;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}

.entender ion-icon {
  font-size: 1.1rem;
}

/* ------------------------------------------------------ dica rápida */

.dica {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  background: var(--life-cartao);
  border-radius: var(--life-raio);
}

.selo {
  flex: none;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  background: var(--life-superficie);
  border-radius: 50%;
}

.selo ion-icon {
  font-size: 1.3rem;
  color: var(--life-verde-texto);
}

.dica-titulo {
  margin: 2px 0 4px;
  font-size: 1.02rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.dica-frase {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

/* ------------------------------------------------------- rodapé */

.origem,
.sem-perfil {
  margin: 16px 2px 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--life-texto-suave);
}

.atalho {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  justify-content: center;
  margin-top: 14px;
  padding: 12px;
  border: 1px solid rgba(14, 48, 80, 0.15);
  border-radius: 999px;
  background: #fff;
  font-size: 0.92rem;
  color: var(--life-azul);
  cursor: pointer;
}

.rodape-nota {
  margin: 10px 2px 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--life-texto-suave);
}

/* ------------------------------------------------------ esqueleto */

.esqueleto {
  background: var(--life-ficha);
  border-radius: 8px;
}

.capa-vazia {
  width: 100%;
  aspect-ratio: 3 / 2;
  border-radius: 0;
}

.linha {
  height: 13px;
  margin-bottom: 10px;
}

.linha.larga {
  width: 62%;
  height: 18px;
  margin-bottom: 14px;
}

.linha.curta {
  width: 45%;
}

.botao-vazio {
  height: 50px;
  margin-top: 16px;
  border-radius: 999px;
}

.selo-vazio {
  flex: none;
  width: 46px;
  height: 46px;
  border-radius: 50%;
}

.dica-texto {
  flex: 1;
  min-width: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .esqueleto {
    animation: respira 1.6s ease-in-out infinite;
  }
}

@keyframes respira {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

/* Visível só para leitor de tela: o esqueleto não diz nada em voz alta. */
.aviso-leitor {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* --------------------------------------------------------- recados */

.recado {
  margin: 20px 2px;
  font-size: 0.95rem;
  color: var(--life-texto-medio);
}

.tentar {
  padding: 12px 20px;
  background: var(--life-verde);
  color: #fff;
  font: inherit;
  font-size: 0.95rem;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}
</style>
