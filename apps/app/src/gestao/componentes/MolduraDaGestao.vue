<template>
  <ion-page>
    <ion-header class="cabecalho">
      <ion-toolbar class="barra">
        <ion-buttons slot="start">
          <ion-back-button :default-href="voltarPara ?? '/gestao'" text="" />
        </ion-buttons>
        <ion-title class="titulo">{{ titulo }}</ion-title>
        <ion-buttons slot="end">
          <slot name="acoes" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="gestao-tela">
      <div class="gestao-conteudo">
        <p v-if="subtitulo" class="gestao-subtitulo">{{ subtitulo }}</p>
        <slot />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';

/**
 * A moldura de toda tela da gestão (F6.5.5).
 *
 * O botão de voltar é o `ion-back-button`, e não um `router.back()` nosso:
 * ele conhece a pilha do Ionic e, quando ela está vazia — alguém abriu a
 * ficha por link direto —, cai no `defaultHref` em vez de não fazer nada.
 */
defineProps<{ titulo: string; subtitulo?: string; voltarPara?: string }>();
</script>

<style scoped>
.barra {
  --background: var(--life-fundo);
  --color: var(--life-texto);
}

.cabecalho {
  box-shadow: none;
}

.titulo {
  font-family: var(--life-serif);
  font-size: 1.1rem;
}
</style>
