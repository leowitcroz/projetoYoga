<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <!-- Esta tela é centralizada e não tem cabeçalho de duas colunas como
             as outras abas, então a marca fica presa no canto, fora do fluxo. -->
        <marca-do-topo class="marca-do-canto" />

        <div class="avatar">
          <ion-icon :icon="personOutline" />
        </div>

        <h1 class="titulo">{{ usuario?.nome }}</h1>
        <p class="email">{{ usuario?.email }}</p>

        <ul class="atalhos">
          <!--
            F6.5.2 — so para quem tem papel de gestão. O aluno nunca vê esta
            linha, e quem a vê chegou aqui pelo "Ver como aluno".
          -->
          <li v-if="ehEquipe">
            <button
              type="button"
              class="atalho"
              data-atalho="voltar-para-gestao"
              @click="voltarParaGestao"
            >
              <ion-icon :icon="briefcaseOutline" />
              <span>
                <strong>Área do Professor</strong>
                <small>Voltar para a gestão</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <button
              type="button"
              class="atalho"
              data-atalho="progresso"
              @click="router.push('/tabs/eu/progresso')"
            >
              <ion-icon :icon="trendingUpOutline" />
              <span>
                <strong>Meu progresso</strong>
                <small>O que você já praticou e estudou</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <button
              type="button"
              class="atalho"
              data-atalho="jornada"
              @click="router.push('/tabs/eu/jornada')"
            >
              <ion-icon :icon="trailSignOutline" />
              <span>
                <strong>Minha jornada</strong>
                <small>O que o seu uso recente mostra</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <button
              type="button"
              class="atalho"
              data-atalho="anotacoes"
              @click="router.push('/tabs/eu/anotacoes')"
            >
              <ion-icon :icon="documentTextOutline" />
              <span>
                <strong>Minhas anotações</strong>
                <small>O que você escreveu para você</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <button type="button" class="atalho" @click="router.push('/tabs/eu/receitas')">
              <ion-icon :icon="bookmarkOutline" />
              <span>
                <strong>Minhas Receitas</strong>
                <small>O que você guardou na Cozinha</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <button type="button" class="atalho" @click="router.push('/tabs/eu/editar')">
              <ion-icon :icon="createOutline" />
              <span>
                <strong>Editar perfil</strong>
                <small>Alergias e intolerâncias</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <!--
              EU-05. As três ações da LGPD moram juntas, numa tela só: antes,
              "excluir conta" ficava solta aqui embaixo, sem as outras duas, e
              era a única coisa que a pessoa conseguia fazer com os dados dela.
            -->
            <button
              type="button"
              class="atalho"
              data-atalho="privacidade"
              @click="router.push('/tabs/eu/privacidade')"
            >
              <ion-icon :icon="shieldOutline" />
              <span>
                <strong>Privacidade</strong>
                <small>Baixar, apagar dados de saúde ou excluir a conta</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
          <li>
            <!--
              EU-06. "Sair da conta" morava solto aqui embaixo; agora fica
              dentro de Configurações, junto dos lembretes — as duas coisas são
              ajustes do aparelho, não atalhos de conteúdo.
            -->
            <button
              type="button"
              class="atalho"
              data-atalho="configuracoes"
              @click="router.push('/tabs/eu/configuracoes')"
            >
              <ion-icon :icon="settingsOutline" />
              <span>
                <strong>Configurações</strong>
                <small>Lembretes de prática e sair da conta</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
        </ul>

        <!-- PRIV-04: a política fica à mão, não só no cadastro. -->
        <button type="button" class="link" @click="verPolitica">Política de privacidade</button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  bookmarkOutline,
  briefcaseOutline,
  chevronForwardOutline,
  createOutline,
  documentTextOutline,
  trailSignOutline,
  personOutline,
  settingsOutline,
  shieldOutline,
  trendingUpOutline,
} from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import MarcaDoTopo from '@/components/MarcaDoTopo.vue';
import { alternarModo, modo } from '@/servicos/modo';
import { sessao } from '@/servicos/sessao';
import { podeAbrirGestao } from '@/gestao/rotas';

const router = useRouter();
const usuario = computed(() => sessao.value?.usuario);
const ehEquipe = computed(() => podeAbrirGestao(usuario.value?.papel));

async function voltarParaGestao() {
  // Quem chegou aqui pela aba Eu sem alternar ainda está marcado como
  // `gestao`; o destino é o mesmo, e o modo fica coerente dos dois jeitos.
  if (modo.value === 'gestao') return void router.push('/gestao');
  await router.push(await alternarModo());
}

function verPolitica() {
  router.push('/politica-de-privacidade');
}
</script>

<style scoped>
.atalhos {
  display: flex;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  margin: 22px 0 18px;
  padding: 0;
  list-style: none;
}

.atalho {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: var(--life-cartao);
  border: 0;
  border-radius: var(--life-raio);
  color: var(--life-azul-profundo);
  font-size: 1.15rem;
  text-align: left;
  cursor: pointer;
}

.atalho span {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.atalho strong {
  font-size: 0.95rem;
  color: var(--life-texto);
}

.atalho small {
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.seta {
  flex: none;
  font-size: 1rem;
  color: var(--life-texto-suave);
}

/* O fundo (luz do alto + folhas) vem da regra de `ion-content.tela` no tema:
   é uma atmosfera só, igual em todas as abas. */

.conteudo {
  position: relative;
  box-sizing: border-box;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: calc(32px + var(--ion-safe-area-top, 0px)) 20px
    calc(20px + var(--ion-safe-area-bottom, 0px));
}

.marca-do-canto {
  position: absolute;
  top: calc(28px + var(--ion-safe-area-top, 0px));
  right: 20px;
}

.avatar {
  width: 76px;
  height: 76px;
  display: grid;
  place-items: center;
  background: var(--life-azul-profundo);
  border-radius: 50%;
  color: #fff;
  font-size: 2.2rem;
}

.titulo {
  margin: 16px 0 4px;
  font-family: var(--life-serif);
  font-size: 1.35rem;
  font-weight: 600;
  color: var(--life-texto);
  text-align: center;
}

.email {
  margin: 0;
  font-size: 0.85rem;
  color: var(--life-texto-medio);
}

.link {
  margin-top: 14px;
  padding: 6px;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.85rem;
  text-decoration: underline;
}
</style>
