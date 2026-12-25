<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="fundo" aria-hidden="true"></div>

      <div class="conteudo">
        <header class="marca">
          <img :src="logo" alt="LIFE" class="logo" />
          <p class="assinatura">Yoga · Ayurveda · Ciência · Filosofia</p>
          <span class="fio" aria-hidden="true"></span>
          <h1 class="chamada">Mais que um app.<br />Uma jornada de vida.</h1>
        </header>

        <div class="acoes">
          <button type="button" class="botao" data-acao="comecar" @click="comecar">
            {{ retomar ? 'Continuar de onde parei' : 'Começar' }}
            <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
          </button>

          <p class="entrar">
            Já tem uma conta?
            <button type="button" class="link" @click="entrar">Entrar</button>
          </p>

          <footer class="rodape">
            <span class="linha"></span>
            <img :src="lotus" alt="" class="lotus" />
            <span class="linha"></span>
            <p class="lema">Prática · Conhecimento · Equilíbrio<br />para a vida</p>
          </footer>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { arrowForwardOutline } from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import logo from '@/assets/logo.png';
import lotus from '@/assets/lotus.png';
import { passoEmQueParou } from '@/servicos/respostas';

const router = useRouter();

/**
 * ONB-08 — a etapa a retomar, quando o app fechou no meio do onboarding.
 *
 * O rótulo muda junto: um botão que diz "Começar" e abre a quinta tela parece
 * defeito, e quem respondeu quatro telas precisa saber que elas não se
 * perderam.
 */
const retomar = ref<string | null>(null);

onMounted(async () => {
  retomar.value = await passoEmQueParou();
});

// "Começar" é para quem ainda não tem conta: vai para as perguntas iniciais,
// que só acontecem uma vez (CHK-06).
async function comecar() {
  // Relê na hora do toque: a tela pode estar aberta desde antes de a pessoa
  // responder alguma etapa em outra aba do navegador.
  router.push((await passoEmQueParou()) ?? '/onboarding');
}

function entrar() {
  router.push('/login');
}
</script>

<style scoped>
.tela {
  --background: #dfe9f1;
}

.fundo {
  position: fixed;
  inset: 0;
  background: url('@/assets/backgroundLogin.jpg') center / cover no-repeat;
  filter: brightness(1.08) saturate(1.12) contrast(1.02);
}

.conteudo {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
  padding: calc(28px + var(--ion-safe-area-top, 0px)) 24px
    calc(26px + var(--ion-safe-area-bottom, 0px));
  text-align: center;
}

.marca {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.logo {
  width: 140px;
  height: auto;
}

.assinatura {
  margin: 10px 0 0;
  font-size: 0.95rem;
  color: #1c4066;
}

.fio {
  display: block;
  width: 56px;
  height: 1px;
  margin: 16px 0;
  background: rgba(20, 48, 79, 0.35);
}

.chamada {
  margin: 0;
  font-family: var(--life-serif);
  font-size: 0.94rem;
  font-weight: bold;
  line-height: 1.32;
  color: #1d4b5b;
}

.acoes {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.botao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  max-width: 22rem;
  padding: 15px 22px;
  font-size: 1.125rem;
  color: #fff;
  background: rgba(47, 110, 148, 0.72);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 999px;
  box-shadow: 0 10px 30px rgba(20, 48, 79, 0.22);
  cursor: pointer;
}

.botao:active {
  background: rgba(35, 90, 125, 0.85);
}

.botao ion-icon {
  font-size: 1.1rem;
}

.entrar {
  margin: 16px 0 0;
  font-size: 0.82rem;
  color: #fff;
  text-shadow: 0 1px 6px rgba(10, 26, 45, 0.45);
}

.link {
  padding: 0;
  background: none;
  border: 0;
  font-size: inherit;
  color: #fff;
  font-weight: 600;
  text-decoration: underline;
  text-shadow: 0 1px 6px rgba(10, 26, 45, 0.45);
  cursor: pointer;
}

.rodape {
  margin-top: 26px;
  width: 100%;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.linha {
  height: 1px;
  background: rgba(255, 255, 255, 0.6);
}

.lotus {
  width: 30px;
  height: auto;
  filter: brightness(0) invert(1) drop-shadow(0 1px 4px rgba(10, 26, 45, 0.4));
  opacity: 0.92;
}

.lema {
  grid-column: 1 / -1;
  margin: 10px 0 0;
  font-size: 0.68rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 1px 6px rgba(10, 26, 45, 0.45);
}
</style>
