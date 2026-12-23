<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Voltar
        </button>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <template v-else-if="receita">
          <capa-de-receita
            :url="receita.imagemUrl"
            :categoria="receita.categoria"
            alta
            class="capa"
          />

          <p class="categoria">
            {{ receita.categoriaNome }}
          </p>
          <h1 class="titulo">{{ receita.titulo }}</h1>
          <p v-if="receita.subtitulo" class="subtitulo">{{ receita.subtitulo }}</p>

          <p class="marcas">
            <span class="marca">
              <ion-icon :icon="timeOutline" />
              {{ receita.tempoMin }} min
            </span>
            <span class="marca">{{ NOME_DA_DIFICULDADE[receita.dificuldade] }}</span>
            <span v-for="objetivo in receita.objetivos" :key="objetivo" class="marca">
              {{ nomeDoObjetivo(objetivo) }}
            </span>
          </p>

          <!--
            COZ-01. Dois avisos diferentes, e a distinção importa:

            - o banner forte é para o que **esta pessoa** não pode comer, e
              vem antes de qualquer ingrediente;
            - a linha discreta lista o que a receita leva, para quem não
              declarou alergia nenhuma poder decidir sozinho.
          -->
          <aside v-if="receita.alergenosEmConflito.length" class="banner">
            <ion-icon :icon="warningOutline" />
            <div>
              <p class="banner-titulo">Atenção: contém o que você não pode comer</p>
              <p class="banner-texto">
                Esta receita leva
                {{ receita.alergenosEmConflito.map((a) => NOME_DO_ALERGENO[a] ?? a).join(', ') }}.
              </p>
            </div>
          </aside>

          <p v-else-if="receita.alergenos.length" class="alergenos">
            <ion-icon :icon="alertCircleOutline" />
            Contém {{ receita.alergenos.map((a) => NOME_DO_ALERGENO[a] ?? a).join(', ') }}.
          </p>

          <button
            type="button"
            class="guardar"
            :class="{ guardada: receita.salva }"
            @click="guardar"
          >
            <ion-icon :icon="receita.salva ? bookmark : bookmarkOutline" />
            {{ receita.salva ? 'Guardada em Minhas Receitas' : 'Salvar em Minhas Receitas' }}
          </button>

          <section class="bloco">
            <h2 class="bloco-titulo">Ingredientes</h2>
            <ul class="ingredientes">
              <li v-for="(item, indice) in receita.ingredientes" :key="indice">{{ item }}</li>
            </ul>
          </section>

          <section class="bloco">
            <h2 class="bloco-titulo">Modo de preparo</h2>
            <ol class="preparo">
              <li v-for="(passo, indice) in receita.preparo" :key="indice">
                <span class="numero">{{ indice + 1 }}</span>
                <span>{{ passo }}</span>
              </li>
            </ol>
          </section>

          <!--
            COZ-02 e seção 9 do plano: os dois blocos ficam separados e
            rotulados. O que a ciência observa e o que a tradição descreve não
            se misturam num parágrafo só.
          -->
          <section v-if="receita.nutricao" class="saber nutricao">
            <h2 class="saber-titulo">Nutrição &amp; Fisiologia</h2>
            <p>{{ receita.nutricao }}</p>
          </section>

          <section v-if="receita.ayurveda" class="saber ayurveda">
            <h2 class="saber-titulo">Visão Ayurvédica</h2>
            <p>{{ receita.ayurveda }}</p>
            <p class="ressalva">Leitura tradicional, sem valor de diagnóstico.</p>
          </section>

          <p class="aviso">
            Esta receita não substitui orientação de nutricionista ou médico.
          </p>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  alertCircleOutline,
  bookmark,
  bookmarkOutline,
  chevronBackOutline,
  timeOutline,
  warningOutline,
} from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CapaDeReceita from '@/components/CapaDeReceita.vue';
import { usarTaxonomiaDaCozinha } from '@/composicoes/taxonomia-da-cozinha';
import {
  alternarSalva,
  buscarReceita,
  NOME_DA_DIFICULDADE,
  type Receita,
} from '@/servicos/cozinha';

const { carregar: carregarTaxonomia, nomeDoObjetivo } = usarTaxonomiaDaCozinha();

const rota = useRoute();
const router = useRouter();

const receita = ref<Receita | null>(null);
const carregando = ref(true);
const erro = ref('');

const NOME_DO_ALERGENO: Record<string, string> = {
  gluten: 'glúten',
  lactose: 'lactose',
  oleaginosas: 'oleaginosas',
  ovo: 'ovo',
  soja: 'soja',
  mel: 'mel',
};

/** COZ-03, com resposta imediata e volta atrás se a chamada falhar. */
async function guardar() {
  const atual = receita.value;
  if (!atual) return;

  const antes = atual.salva;
  atual.salva = !antes;
  try {
    const resultado = await alternarSalva(atual.id);
    atual.salva = resultado.salva;
  } catch {
    atual.salva = antes;
  }
}

onMounted(async () => {
  try {
    // Os nomes dos objetivos vêm da taxonomia; sem ela, o chip mostra o slug.
    carregarTaxonomia().catch(() => undefined);
    receita.value = await buscarReceita(String(rota.params.id));
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir a receita';
  } finally {
    carregando.value = false;
  }
});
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
  margin-bottom: 14px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  cursor: pointer;
}

.capa {
  margin-bottom: 14px;
}

.categoria {
  margin: 0 0 2px;
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--life-texto-suave);
}

.titulo {
  margin: 0 0 4px;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  line-height: 1.2;
  color: var(--life-azul-profundo);
}

.subtitulo {
  margin: 0 0 12px;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.marcas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 14px;
}

.marca {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--life-ficha);
  font-size: 0.78rem;
  color: var(--life-azul-profundo);
}

.banner {
  display: flex;
  gap: 11px;
  margin: 0 0 16px;
  padding: 14px 15px;
  background: #fbe9e9;
  border: 1px solid #e0b4b4;
  border-radius: var(--life-raio-pequeno);
  color: #8a2f2f;
  font-size: 1.15rem;
}

.banner-titulo {
  margin: 0 0 3px;
  font-size: 0.9rem;
  font-weight: 600;
}

.banner-texto {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.5;
}

.guardar {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 20px;
  padding: 13px;
  background: var(--life-ficha);
  border: 0;
  border-radius: 999px;
  color: var(--life-azul-profundo);
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;
}

.guardar.guardada {
  background: var(--life-verde);
  color: #fff;
}

.alergenos {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 18px;
  padding: 11px 14px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  border-radius: var(--life-raio-pequeno);
  font-size: 0.85rem;
  color: var(--life-texto-medio);
}

.bloco {
  margin-bottom: 20px;
}

.bloco-titulo {
  margin: 0 0 10px;
  font-family: var(--life-serif);
  font-size: 1.15rem;
  color: var(--life-azul-profundo);
}

.ingredientes {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ingredientes li {
  padding: 9px 0 9px 18px;
  border-bottom: 1px solid var(--life-borda);
  font-size: 0.92rem;
  color: var(--life-texto);
  position: relative;
}

.ingredientes li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 17px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--life-verde);
}

.ingredientes li:last-child {
  border-bottom: 0;
}

.preparo {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.preparo li {
  display: flex;
  gap: 12px;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--life-texto);
}

.numero {
  flex: none;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.78rem;
}

/* Os dois saberes, cada um no seu lugar */

.saber {
  margin-bottom: 14px;
  padding: 15px 16px;
  border-radius: var(--life-raio);
}

.saber-titulo {
  margin: 0 0 6px;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.saber p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--life-texto-medio);
}

.nutricao {
  background: var(--life-apoio);
}

.nutricao .saber-titulo {
  color: var(--life-azul);
}

.ayurveda {
  background: var(--life-creme);
}

.ayurveda .saber-titulo {
  color: var(--life-verde-texto);
}

.ressalva {
  margin-top: 8px !important;
  font-size: 0.76rem !important;
  color: var(--life-texto-suave) !important;
}

.aviso {
  margin: 4px 0 0;
  font-size: 0.78rem;
  line-height: 1.5;
  text-align: center;
  color: var(--life-texto-suave);
}

.recado {
  padding: 40px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
