<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Minhas Receitas</h1>
        <p class="subtitulo">
          {{ receitas.length }}
          {{ receitas.length === 1 ? 'receita guardada' : 'receitas guardadas' }}
        </p>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <div v-else-if="receitas.length === 0" class="vazio">
          <ion-icon :icon="bookmarkOutline" />
          <p class="vazio-titulo">Nenhuma receita guardada ainda</p>
          <p class="vazio-texto">
            Toque no marcador de qualquer receita na Cozinha e ela aparece aqui.
          </p>
          <button type="button" class="ir" @click="router.push('/tabs/cozinha')">
            Ir para a Cozinha
          </button>
        </div>

        <ul v-else class="lista">
          <li v-for="receita in receitas" :key="receita.id">
            <div class="receita">
              <button class="abrir" type="button" @click="abrir(receita.id)">
                <capa-de-receita
                  :url="receita.imagemUrl"
                  :categoria="receita.categoria"
                  class="receita-capa"
                />
                <span class="receita-texto">
                  <span class="receita-titulo">{{ receita.titulo }}</span>
                  <span class="receita-detalhe">
                    {{ receita.tempoMin }} min · {{ NOME_DA_DIFICULDADE[receita.dificuldade] }}
                  </span>
                  <span v-if="receita.alergenosEmConflito.length" class="selo">
                    <ion-icon :icon="alertCircleOutline" />
                    Contém
                    {{ receita.alergenosEmConflito.map((a) => NOME_DA_ALERGIA[a] ?? a).join(', ') }}
                  </span>
                </span>
              </button>

              <button
                type="button"
                class="remover"
                :aria-label="`Remover ${receita.titulo} das salvas`"
                @click="remover(receita.id)"
              >
                <ion-icon :icon="bookmark" />
              </button>
            </div>
          </li>
        </ul>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { alertCircleOutline, bookmark, bookmarkOutline, chevronBackOutline } from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import CapaDeReceita from '@/components/CapaDeReceita.vue';
import {
  alternarSalva,
  listarSalvas,
  NOME_DA_ALERGIA,
  NOME_DA_DIFICULDADE,
  type ReceitaDaLista,
} from '@/servicos/cozinha';

const router = useRouter();
const receitas = ref<ReceitaDaLista[]>([]);
const carregando = ref(true);
const erro = ref('');

onMounted(async () => {
  try {
    receitas.value = await listarSalvas();
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
  } finally {
    carregando.value = false;
  }
});

/** Sai da lista na hora: esperar o servidor para ver o efeito trava a mão. */
async function remover(id: string) {
  const antes = receitas.value;
  receitas.value = receitas.value.filter((receita) => receita.id !== id);
  try {
    await alternarSalva(id);
  } catch {
    receitas.value = antes;
    erro.value = 'Não foi possível remover agora';
  }
}

function abrir(id: string) {
  router.push(`/tabs/cozinha/receita/${id}`);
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
  margin: 0 0 2px;
  font-family: var(--life-serif);
  font-size: 1.6rem;
  color: var(--life-azul-profundo);
}

.subtitulo {
  margin: 0 0 18px;
  font-size: 0.88rem;
  color: var(--life-texto-medio);
}

.vazio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 36px 20px;
  background: var(--life-cartao);
  border-radius: var(--life-raio);
  text-align: center;
  color: var(--life-texto-suave);
  font-size: 1.8rem;
}

.vazio-titulo {
  margin: 8px 0 0;
  font-size: 0.98rem;
  font-weight: 600;
  color: var(--life-texto);
}

.vazio-texto {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.ir {
  margin-top: 14px;
  padding: 11px 22px;
  background: var(--life-verde);
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.receita {
  display: flex;
  align-items: stretch;
  gap: 6px;
  padding: 10px;
  background: var(--life-cartao);
  border-radius: var(--life-raio);
}

.abrir {
  flex: 1;
  display: flex;
  gap: 12px;
  padding: 0;
  background: none;
  border: 0;
  text-align: left;
  min-width: 0;
  cursor: pointer;
}

.receita-capa {
  flex: none;
  width: 92px;
}

.receita-texto {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.receita-titulo {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--life-texto);
}

.receita-detalhe {
  font-size: 0.78rem;
  color: var(--life-texto-medio);
}

.selo {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 3px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  font-size: 0.72rem;
  color: #8a5a20;
}

.remover {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  background: none;
  border: 0;
  color: var(--life-verde);
  font-size: 1.2rem;
  cursor: pointer;
}
</style>
