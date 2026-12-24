<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Ayurveda
        </button>

        <h1 class="titulo">Meu Ayurveda</h1>
        <p class="subtitulo">
          Uma leitura tradicional do Ayurveda, complementar à sua prática. Não é diagnóstico nem
          substitui avaliação de saúde.
        </p>

        <p v-if="erro" class="erro">{{ erro }}</p>

        <!-- AYV-01: a constituição declarada no cadastro. Não muda com o dia. -->
        <section class="bloco" data-campo="prakriti">
          <h2 class="bloco-titulo">Sua constituição (Prakṛti)</h2>
          <template v-if="meu?.prakriti">
            <p class="valor">{{ NOME_DO_DOSHA[meu.prakriti] ?? meu.prakriti }}</p>
            <p class="ajuda">
              É o ponto de partida que você escolheu no cadastro, e segue sendo seu enquanto você
              não refizer a avaliação.
            </p>
          </template>
          <p v-else class="ajuda">
            Você ainda não respondeu a avaliação. Ela leva um minuto e é o que permite ao app
            apontar o que está fora do seu eixo.
          </p>
        </section>

        <!-- AYV-01: a tendência de hoje, com os sinais à vista. Contagem
             inteira: AYU-001 proíbe a precisão matemática falsa. -->
        <section class="bloco" data-campo="tendencia">
          <h2 class="bloco-titulo">Tendência de hoje (Vikṛti)</h2>
          <template v-if="meu?.tendencia">
            <p class="valor">{{ NOME_DO_DOSHA[meu.tendencia.dosha] ?? meu.tendencia.dosha }}</p>
            <p class="ajuda">
              {{ contagem }} no que você respondeu nesta semana e hoje. É o que a leitura do dia usa
              — e pode mudar amanhã.
            </p>
          </template>
          <p v-else class="ajuda">
            Nenhum sinal predominante no que você respondeu. Nada a ajustar hoje.
          </p>
        </section>

        <button
          v-if="meu && !meu.respondidoNaSemana"
          type="button"
          class="botao"
          data-acao="checkin-semanal"
          @click="router.push('/tabs/ayurveda/semanal')"
        >
          Responder o check-in da semana
        </button>

        <button type="button" class="botao claro" data-acao="refazer" @click="refazer">
          {{ meu?.prakriti ? 'Refazer a avaliação' : 'Responder a avaliação' }}
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { buscarMeuAyurveda, NOME_DO_DOSHA, type MeuAyurveda } from '@/servicos/ayurveda';

const router = useRouter();
const meu = ref<MeuAyurveda | null>(null);
const erro = ref('');

/** "2 sinais", "1 sinal" — inteiro, e com o plural certo. */
const contagem = computed(() => {
  const quantos = meu.value?.tendencia?.sinais.length ?? 0;
  return quantos === 1 ? '1 sinal' : `${quantos} sinais`;
});

onMounted(async () => {
  try {
    meu.value = await buscarMeuAyurveda();
  } catch {
    erro.value = 'Não foi possível ler o seu perfil agora.';
  }
});

/** AYV-04 — a mesma tela do passo 4, em modo de edição. */
function refazer(): void {
  router.push('/onboarding/ayurveda?refazer=1');
}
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
  margin: 0;
  font-family: var(--life-fonte-titulo);
  font-size: 1.6rem;
  color: var(--life-azul);
}

.subtitulo {
  margin: 4px 0 18px;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--life-cinza-texto);
}

.bloco {
  margin-bottom: 14px;
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(14, 48, 80, 0.08);
}

.bloco-titulo {
  margin: 0 0 6px;
  font-size: 0.95rem;
  color: var(--life-azul);
}

.valor {
  margin: 0 0 4px;
  font-family: var(--life-fonte-titulo);
  font-size: 1.35rem;
  color: var(--life-verde-texto);
}

.ajuda {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--life-cinza-texto);
}

.erro {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: #a33;
}

.botao {
  width: 100%;
  margin-top: 8px;
  padding: 13px;
  border: 0;
  border-radius: 999px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.95rem;
  cursor: pointer;
}

.botao.claro {
  background: #fff;
  border: 1px solid rgba(14, 48, 80, 0.15);
  color: var(--life-azul);
}
</style>
