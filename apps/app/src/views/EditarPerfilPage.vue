<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Editar perfil</h1>

        <section class="bloco">
          <h2 class="bloco-titulo">Alergias e intolerâncias</h2>
          <p class="explicacao">
            Receitas com o que você não pode comer deixam de aparecer na Cozinha. Você pode ligar
            a exibição delas lá, com o aviso à vista.
          </p>

          <p v-if="carregando" class="recado">Carregando...</p>
          <seletor-de-alergias v-else v-model="escolhidas" />

          <p v-if="erro" class="erro">{{ erro }}</p>
          <p v-if="salvo" class="feito">Alergias salvas. A Cozinha já está atualizada.</p>

          <button type="button" class="salvar" :disabled="salvando || carregando" @click="salvar">
            {{ salvando ? 'Salvando...' : 'Salvar' }}
          </button>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SeletorDeAlergias from '@/components/SeletorDeAlergias.vue';
import { buscarPerfil, salvarAlergias } from '@/servicos/cozinha';

const router = useRouter();
const escolhidas = ref<string[]>([]);
const carregando = ref(true);
const salvando = ref(false);
const salvo = ref(false);
const erro = ref('');

onMounted(async () => {
  try {
    const perfil = await buscarPerfil();
    escolhidas.value = perfil.alergias ?? [];
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
  } finally {
    carregando.value = false;
  }
});

async function salvar() {
  salvando.value = true;
  erro.value = '';
  salvo.value = false;
  try {
    await salvarAlergias(escolhidas.value);
    salvo.value = true;
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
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
  margin: 0 0 20px;
  font-family: var(--life-serif);
  font-size: 1.6rem;
  color: var(--life-azul-profundo);
}

.bloco-titulo {
  margin: 0 0 6px;
  font-family: var(--life-serif);
  font-size: 1.15rem;
  color: var(--life-azul-profundo);
}

.explicacao {
  margin: 0 0 16px;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.erro {
  margin: 14px 0 0;
  font-size: 0.85rem;
  color: #a33;
}

.feito {
  margin: 14px 0 0;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}

.salvar {
  width: 100%;
  margin-top: 20px;
  padding: 14px;
  background: var(--life-verde);
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.salvar[disabled] {
  opacity: 0.6;
}

.recado {
  padding: 20px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
