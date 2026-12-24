<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="fundo" aria-hidden="true"></div>

      <div class="layout">
        <!-- Espaço da paisagem, sem conteúdo -->
        <div class="lateral" aria-hidden="true"></div>

        <section class="painel">
          <header class="topo">
            <button type="button" class="voltar" aria-label="Voltar" @click="router.back()">
              <ion-icon :icon="chevronBackOutline" />
            </button>

            <ol class="passos" :aria-label="rotuloPasso">
              <li v-for="i in total" :key="i" class="ponto" :class="{ feito: i <= passo }"></li>
            </ol>

            <button type="button" class="pular" data-acao="pular" @click="pular">Pular</button>
          </header>

          <p class="passo-texto">Passo {{ passo }} de {{ total }}</p>

          <h1 class="titulo">Antes de falar de saúde</h1>
          <p class="subtitulo">
            A próxima pergunta é sobre condições de saúde. É a informação mais sensível que o LIFE
            guarda, e por isso ela só é coletada com a sua autorização.
          </p>

          <ul class="fatos">
            <li>Usamos essas informações só para escolher práticas mais seguras para você.</li>
            <li>Elas nunca aparecem no painel dos professores nem em relatório nenhum.</li>
            <li>Você pode retirar a autorização e apagar esses dados quando quiser, em Eu.</li>
          </ul>

          <label class="aceite">
            <input v-model="aceitou" type="checkbox" class="caixa" data-campo="consentimento" />
            <span>
              Autorizo o LIFE a guardar e usar minhas informações de saúde para recomendar práticas
              mais seguras.
            </span>
          </label>

          <p class="aviso">
            Prefere não responder? Toque em Pular. Suas recomendações ficam
            <strong>mais conservadoras</strong> — práticas de menor demanda, sem as adaptações que
            só fazem sentido quando a gente sabe o que considerar. Nada se perde do resto do
            cadastro.
          </p>

          <button
            type="button"
            class="continuar"
            :disabled="!aceitou"
            data-acao="continuar"
            @click="continuar"
          >
            Continuar
            <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
          </button>

          <p class="politica">
            <button type="button" class="link" @click="router.push('/politica-de-privacidade')">
              Ler a política de privacidade
            </button>
          </p>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { arrowForwardOutline, chevronBackOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { registrarConsentimentoSaude } from '@/servicos/respostas';

/**
 * Consentimento de saúde em tela própria (ONB-03).
 *
 * A caixa nasce desmarcada e o Continuar só liga depois que a pessoa marca:
 * consentimento sobre dado sensível é ato, não omissão. Antes desta tela, o
 * app deduzia a autorização de a pessoa ter marcado alguma condição — o que
 * tornava a pergunta a própria resposta.
 */

const router = useRouter();
const passo = 3;
const total = 6;
const rotuloPasso = computed(() => 'Passo ' + passo + ' de ' + total);

const aceitou = ref(false);

async function continuar() {
  if (!aceitou.value) return;

  await registrarConsentimentoSaude(true);
  router.push('/onboarding/saude');
}

/**
 * MOT-12 — pular é recusar, e a recusa é registrada como resposta.
 *
 * Pular o consentimento não é pular o onboarding: as etapas 4, 5 e 6 não têm
 * nada de saúde, e tirá-las da pessoa por causa desta recusa seria castigo.
 */
async function pular() {
  await registrarConsentimentoSaude(false);
  router.push('/onboarding/ayurveda');
}
</script>

<style scoped>
.tela {
  --background: #fff;
}

.layout {
  position: relative;
  min-height: 100%;
  display: flex;
}

.lateral {
  flex: 1;
}

.painel {
  box-sizing: border-box;
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: calc(18px + var(--ion-safe-area-top, 0px)) 18px
    calc(18px + var(--ion-safe-area-bottom, 0px));
}

.topo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.voltar,
.pular {
  padding: 4px;
  background: none;
  border: 0;
  color: var(--life-texto-medio);
}

.voltar {
  font-size: 1.3rem;
}

.pular {
  margin-left: auto;
  font-size: 0.85rem;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.passos {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  gap: 6px;
}

.ponto {
  width: 22px;
  height: 4px;
  border-radius: 999px;
  background: var(--life-borda);
}

.ponto.feito {
  background: var(--life-verde);
}

.passo-texto {
  margin: 0;
  font-size: 0.75rem;
  color: var(--life-texto-suave);
}

.titulo {
  margin: 0;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--life-texto);
}

.subtitulo {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.fatos {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--life-texto-medio);
}

.aceite {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  font-size: 0.85rem;
  line-height: 1.45;
  color: var(--life-texto);
}

.caixa {
  flex: none;
  width: 20px;
  height: 20px;
  margin: 2px 0 0;
  accent-color: var(--life-verde);
}

.aviso {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--life-texto-suave);
}

.continuar {
  margin-top: auto;
  width: 100%;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.95rem;
  font-weight: 600;
  border: 0;
  border-radius: 999px;
}

.continuar[disabled] {
  opacity: 0.45;
}

.politica {
  margin: 0;
  text-align: center;
}

.link {
  padding: 4px;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.82rem;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
