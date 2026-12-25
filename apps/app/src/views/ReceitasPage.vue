<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Cozinha
        </button>

        <h1 class="titulo">Receitas</h1>
        <p class="subtitulo">
          {{ receitas.length }} {{ receitas.length === 1 ? 'receita' : 'receitas' }}
          <template v-if="temFiltro"> com os filtros escolhidos</template>
        </p>

        <label class="busca">
          <ion-icon :icon="searchOutline" />
          <input
            v-model="termo"
            type="search"
            placeholder="Buscar receitas..."
            enterkeyhint="search"
            @keyup.enter="recarregar"
          />
          <button
            v-if="termo"
            type="button"
            class="limpar-busca"
            aria-label="Limpar a busca"
            @click="limparBusca"
          >
            <ion-icon :icon="closeOutline" />
          </button>
        </label>

        <div class="grupo">
          <h2 class="grupo-titulo">Objetivo</h2>
          <ul class="fichas">
            <li v-for="objetivo in objetivos" :key="objetivo.id">
              <button
                type="button"
                class="ficha"
                :class="{ ativa: escolha.objetivo === objetivo.slug }"
                @click="alternar('objetivo', objetivo.slug)"
              >
                {{ objetivo.nome }}
              </button>
            </li>
          </ul>
        </div>

        <div class="grupo">
          <h2 class="grupo-titulo">Categoria</h2>
          <ul class="fichas">
            <li v-for="categoria in categorias" :key="categoria.id">
              <button
                type="button"
                class="ficha"
                :class="{ ativa: escolha.categoria === categoria.slug }"
                @click="alternar('categoria', categoria.slug)"
              >
                {{ categoria.nome }}
              </button>
            </li>
          </ul>
        </div>

        <!--
          COZ-01: a lista esconde o que a pessoa não pode comer, mas dizer
          quantas sumiram é o que separa "protegido" de "quebrado". Sem isso,
          ela veria uma lista curta sem entender por quê.
        -->
        <div v-if="escondidas > 0 || escolha.comAlergenos" class="alergia">
          <p class="alergia-texto">
            <ion-icon :icon="shieldCheckmarkOutline" />
            <template v-if="!escolha.comAlergenos">
              {{ escondidas }}
              {{ escondidas === 1 ? 'receita escondida' : 'receitas escondidas' }} por conter o que
              você não pode comer.
            </template>
            <template v-else>Mostrando também o que contém seus alérgenos.</template>
          </p>
          <button type="button" class="alergia-botao" @click="alternarAlergenos">
            {{ escolha.comAlergenos ? 'Esconder de novo' : 'Mostrar mesmo assim' }}
          </button>
        </div>

        <button v-if="temFiltro" type="button" class="limpar" @click="limpar">
          Limpar filtros
        </button>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>
        <p v-else-if="receitas.length === 0" class="recado">
          Nenhuma receita com esses filtros. Tente outra combinação.
        </p>

        <ul v-else class="lista">
          <li v-for="receita in receitas" :key="receita.id">
            <div class="receita">
              <button type="button" class="abrir" @click="abrir(receita.id)">
                <capa-de-receita
                  :url="receita.imagemUrl"
                  :categoria="receita.categoria"
                  class="receita-capa"
                />
                <span class="receita-texto">
                  <span class="receita-categoria">
                    {{ receita.categoriaNome }}
                  </span>
                  <span class="receita-titulo">{{ receita.titulo }}</span>
                  <span class="receita-detalhe">
                    {{ receita.tempoMin }} min ·
                    {{ NOME_DA_DIFICULDADE[receita.dificuldade] }}
                  </span>
                  <span v-if="receita.alergenosEmConflito.length" class="selo">
                    <ion-icon :icon="alertCircleOutline" />
                    Contém
                    {{ receita.alergenosEmConflito.map((a) => NOME_DA_ALERGIA[a] ?? a).join(', ') }}
                  </span>
                  <span v-else-if="receita.destaqueTag" class="etiqueta">
                    {{ receita.destaqueTag }}
                  </span>
                </span>
              </button>

              <button
                type="button"
                class="salvar"
                :class="{ guardada: receita.salva }"
                :aria-label="receita.salva ? 'Remover das salvas' : 'Salvar receita'"
                @click="guardar(receita)"
              >
                <ion-icon :icon="receita.salva ? bookmark : bookmarkOutline" />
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
import {
  alertCircleOutline,
  bookmark,
  bookmarkOutline,
  chevronBackOutline,
  closeOutline,
  searchOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CapaDeReceita from '@/components/CapaDeReceita.vue';
import { usarTaxonomiaDaCozinha } from '@/composicoes/taxonomia-da-cozinha';
import {
  alternarSalva,
  listarReceitas,
  NOME_DA_ALERGIA,
  NOME_DA_DIFICULDADE,
  type ReceitaDaLista,
} from '@/servicos/cozinha';

const { categorias, objetivos, carregar: carregarTaxonomia } = usarTaxonomiaDaCozinha();

const rota = useRoute();
const router = useRouter();

const receitas = ref<ReceitaDaLista[]>([]);
const carregando = ref(true);
const erro = ref('');
const termo = ref('');

/** A tela abre já filtrada quando vem de uma categoria ou objetivo da aba. */
const escondidas = ref(0);
const escolha = reactive<{ categoria?: string; objetivo?: string; comAlergenos?: boolean }>({});
const temFiltro = computed(() =>
  Boolean(escolha.categoria || escolha.objetivo || termo.value.trim()),
);

onMounted(async () => {
  escolha.categoria = (rota.query.categoria as string) || undefined;
  escolha.objetivo = (rota.query.objetivo as string) || undefined;
  termo.value = (rota.query.busca as string) || '';
  // Os chips podem falhar sem levar a lista junto: filtrar é atalho.
  carregarTaxonomia().catch(() => undefined);
  await recarregar();
});

async function recarregar() {
  carregando.value = true;
  erro.value = '';
  try {
    const lista = await listarReceitas({
      categoria: escolha.categoria,
      objetivo: escolha.objetivo,
      busca: termo.value.trim() || undefined,
      comAlergenos: escolha.comAlergenos,
    });
    receitas.value = lista.receitas;
    escondidas.value = lista.escondidas;
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
    receitas.value = [];
  } finally {
    carregando.value = false;
  }
}

/** Tocar no filtro já ativo desliga: é como a pessoa espera desfazer. */
function alternar(campo: 'categoria' | 'objetivo', valor: string) {
  escolha[campo] = escolha[campo] === valor ? undefined : valor;
  void recarregar();
}

function limparBusca() {
  termo.value = '';
  void recarregar();
}

function limpar() {
  escolha.categoria = undefined;
  escolha.objetivo = undefined;
  termo.value = '';
  void recarregar();
}

function alternarAlergenos() {
  escolha.comAlergenos = !escolha.comAlergenos;
  void recarregar();
}

/** COZ-03, com a mesma resposta imediata da aba. */
async function guardar(receita: ReceitaDaLista) {
  const antes = receita.salva;
  receita.salva = !antes;
  try {
    const resultado = await alternarSalva(receita.id);
    receita.salva = resultado.salva;
  } catch {
    receita.salva = antes;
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
  margin: 0 0 16px;
  font-size: 0.88rem;
  color: var(--life-texto-medio);
}

.busca {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  padding: 11px 14px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  color: var(--life-texto-suave);
}

.busca input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  font: inherit;
  font-size: 0.9rem;
  color: var(--life-texto);
}

.limpar-busca {
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-texto-suave);
  cursor: pointer;
}

.grupo {
  margin-bottom: 14px;
}

.grupo-titulo {
  margin: 0 0 8px;
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--life-texto-suave);
}

.fichas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ficha {
  padding: 9px 16px;
  background: var(--life-ficha);
  border: 0;
  border-radius: 999px;
  color: var(--life-azul-profundo);
  font-size: 0.82rem;
  cursor: pointer;
}

.ficha.ativa {
  background: var(--life-verde);
  color: #fff;
}

.limpar {
  margin-bottom: 18px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.82rem;
  text-decoration: underline;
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

.alergia {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px 14px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  border-radius: var(--life-raio-pequeno);
}

.alergia-texto {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.45;
  color: var(--life-texto-medio);
}

.alergia-botao {
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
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

.salvar {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  background: none;
  border: 0;
  color: var(--life-texto-suave);
  font-size: 1.15rem;
  cursor: pointer;
}

.salvar.guardada {
  color: var(--life-verde);
}

.selo {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  font-size: 0.7rem;
  color: #8a5a20;
}

.receita-capa {
  flex: none;
  width: 96px;
}

.receita-texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.receita-categoria {
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--life-texto-suave);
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

.etiqueta {
  align-self: flex-start;
  margin-top: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--life-superficie);
  font-size: 0.72rem;
  color: var(--life-verde-texto);
}

.recado {
  padding: 32px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
