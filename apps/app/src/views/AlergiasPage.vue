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

            <button type="button" class="pular" @click="pular">Pular</button>
          </header>

          <p class="passo-texto">Passo {{ passo }} de {{ total }}</p>

          <h1 class="titulo">Alguma alergia alimentar?</h1>
          <p class="subtitulo">
            Receitas com o que você não pode comer deixam de aparecer na Cozinha. Pode preencher
            depois, em Eu.
          </p>

          <seletor-de-alergias v-model="escolhidas" class="seletor" />

          <p v-if="erro" class="erro">{{ erro }}</p>

          <button type="button" class="continuar" :disabled="salvando" @click="continuar">
            {{ salvando ? 'Salvando...' : 'Continuar' }}
            <ion-icon :icon="arrowForwardOutline" />
          </button>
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
import SeletorDeAlergias from '@/components/SeletorDeAlergias.vue';
import { guardarPasso } from '@/servicos/respostas';

const router = useRouter();
const passo = 6;
const total = 6;
const rotuloPasso = computed(() => 'Passo ' + passo + ' de ' + total);

const escolhidas = ref<string[]>([]);
const salvando = ref(false);
const erro = ref('');

/**
 * Pular não é o mesmo que "não tenho alergia".
 *
 * Quem pula fica sem resposta registrada, e o app pode perguntar de novo em
 * Eu. Quem responde "não tenho" fica respondido, e não é incomodado outra
 * vez. Tratar os dois como iguais faria o app ou insistir com quem já
 * respondeu, ou assumir que quem pulou não tem alergia nenhuma — e o segundo
 * erro é o perigoso.
 */
function pular() {
  router.push('/criar-conta');
}

async function continuar() {
  salvando.value = true;
  erro.value = '';
  try {
    await guardarPasso(6, { alergias: escolhidas.value, alergiasRespondido: true });
    // ONB-07 — o resumo vem antes da conta: conferir o perfil depois de criar
    // login e senha seria conferir tarde demais.
    router.push('/onboarding/resumo');
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}
</script>

<style scoped>
.tela {
  --background: #fff;
}

/* Mesmo fundo dos passos 1 a 5. */
.fundo {
  position: fixed;
  inset: 0;
  background: url('@/assets/fundo-perguntas.jpg') left center / cover no-repeat;
}

.layout {
  position: relative;
  display: flex;
  min-height: 100%;
}

.lateral {
  flex: none;
  width: 38%;
  max-width: 22rem;
}

.painel {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: calc(14px + var(--ion-safe-area-top, 0px)) 16px
    calc(16px + var(--ion-safe-area-bottom, 0px)) 20px;
}

.topo {
  display: flex;
  align-items: center;
  gap: 5px;
}

.voltar {
  display: flex;
  padding: 6px;
  background: none;
  border: 0;
  color: var(--life-azul-profundo);
  font-size: 1.1rem;
  cursor: pointer;
}

.passos {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  padding: 0 6px;
  list-style: none;
}

.ponto {
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: rgba(30, 51, 68, 0.14);
}

.ponto.feito {
  background: var(--life-azul);
}

.pular {
  padding: 6px 2px;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.88rem;
  cursor: pointer;
}

.passo-texto {
  margin: 10px 0 0;
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--life-texto-suave);
}

.titulo {
  margin: 6px 0 4px;
  font-family: var(--life-serif);
  font-size: 1.7rem;
  line-height: 1.15;
  color: var(--life-azul-profundo);
}

.subtitulo {
  margin: 0 0 22px;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.seletor {
  margin-bottom: 24px;
}

.erro {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: #a33;
}

.continuar {
  margin-top: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 15px;
  background: var(--life-azul);
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

.continuar[disabled] {
  opacity: 0.6;
}

/*
 * No celular a arte nao divide a linha com o formulario.
 *
 * A moldura do cadastro reservava 38 a 41% da largura para a arte em
 * qualquer tela. Num iPhone 13 (390px) isso deixava 202px para o conteudo, e
 * como o Ionic herda `overflow-wrap: break-word`, as palavras partiam ao meio
 * em vez de so apertar: "Basic/o", "Experi/ente". Abaixo de 1024px a moldura
 * empilha — a arte vira faixa no topo, mostrando a marca e a frase, e o
 * formulario vem abaixo em largura inteira, sobre superficie propria para o
 * texto nao disputar leitura com a foto.
 *
 * Os 34vh da faixa seguem a arte, nao um palpite: a frase termina a 34,7% da
 * altura da imagem, e como a proporcao dela (0,57) e proxima a de um celular,
 * `cover` deixa esse ponto perto de 34vh em telas de 0,46 a 0,57.
 */
@media (max-width: 1023.98px) {
  .layout {
    flex-direction: column;
  }

  .lateral {
    width: auto;
    max-width: none;
    height: 34vh;
    min-height: 180px;
  }

  .painel {
    background: rgba(247, 244, 238, 0.93);
    border-radius: var(--life-raio) var(--life-raio) 0 0;
  }
}
</style>
