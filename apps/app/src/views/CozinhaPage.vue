<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <header class="topo topo-com-marca">
          <div>
            <h1 class="titulo">Cozinha Saudável</h1>
            <p class="subtitulo">Alimentação consciente para o seu dia.</p>
          </div>
          <marca-do-topo />
        </header>

        <label class="busca">
          <ion-icon :icon="searchOutline" />
          <input
            v-model="termo"
            type="search"
            placeholder="Buscar receitas..."
            enterkeyhint="search"
            @keyup.enter="buscar"
          />
        </label>

        <ul class="categorias">
          <li v-for="categoria in categorias" :key="categoria.id">
            <button
              type="button"
              class="categoria"
              :class="`gaveta-${tomDaCategoria(categoria.slug)}`"
              @click="abrirReceitas({ categoria: categoria.slug })"
            >
              <ion-icon :icon="iconeDaCozinha(categoria.icone)" />
              <span>{{ categoria.nome }}</span>
            </button>
          </li>
        </ul>

        <p v-if="erro" class="recado">{{ erro }}</p>

        <section v-if="destaques.length" class="bloco">
          <header class="bloco-topo">
            <h2 class="bloco-titulo">Para você hoje</h2>
            <button type="button" class="ver-todos" @click="abrirReceitas({})">Ver todos</button>
          </header>

          <ul class="destaques">
            <li v-for="receita in destaques" :key="receita.id">
              <div class="cartao">
                <div class="cartao-capa">
                  <button
                    type="button"
                    class="abrir-capa"
                    :aria-label="`Abrir ${receita.titulo}`"
                    @click="abrirReceita(receita.id)"
                  >
                    <capa-de-receita :url="receita.imagemUrl" :categoria="receita.categoria" />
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

                <button type="button" class="cartao-texto" @click="abrirReceita(receita.id)">
                  <span class="cartao-titulo">{{ receita.titulo }}</span>
                  <span class="cartao-detalhe">
                    <ion-icon :icon="timeOutline" />
                    {{ receita.tempoMin }} min
                    <ion-icon :icon="barbellOutline" class="separa" />
                    {{ NOME_DA_DIFICULDADE[receita.dificuldade] }}
                  </span>

                  <!-- COZ-01: quando a pessoa escolheu ver o que não pode
                       comer, o aviso vem junto, nunca calado. -->
                  <span v-if="receita.alergenosEmConflito.length" class="selo">
                    <ion-icon :icon="alertCircleOutline" />
                    Contém
                    {{ receita.alergenosEmConflito.map((a) => NOME_DA_ALERGIA[a] ?? a).join(', ') }}
                  </span>
                  <span v-else-if="receita.destaqueTag" class="etiqueta">
                    {{ receita.destaqueTag }}
                  </span>
                </button>
              </div>
            </li>
          </ul>
        </section>

        <section class="bloco">
          <h2 class="bloco-titulo">Explore por objetivo</h2>
          <ul class="fichas">
            <li v-for="objetivo in objetivos" :key="objetivo.id">
              <button
                type="button"
                class="ficha"
                @click="abrirReceitas({ objetivo: objetivo.slug })"
              >
                <ion-icon :icon="iconeDaCozinha(objetivo.icone)" />
                {{ objetivo.nome }}
              </button>
            </li>
          </ul>
        </section>

        <section v-if="ensinos.length" class="bloco">
          <header class="bloco-topo">
            <h2 class="bloco-titulo">Aprenda na cozinha</h2>
            <button type="button" class="ver-todos" @click="router.push('/tabs/cozinha/ensinos')">
              Ver todos
            </button>
          </header>

          <ul class="ensinos">
            <li v-for="ensino in ensinos.slice(0, 2)" :key="ensino.id">
              <button type="button" class="ensino" @click="abrirEnsino(ensino.id)">
                <capa-de-receita :url="ensino.imagemUrl" categoria="chas" class="ensino-capa" />
                <span class="ensino-texto">
                  <strong>{{ ensino.titulo }}</strong>
                  <span class="detalhe">{{ ensino.resumo }}</span>
                </span>
              </button>
            </li>
          </ul>
        </section>

        <p v-if="carregando" class="recado">Carregando...</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  alertCircleOutline,
  barbellOutline,
  bookmark,
  bookmarkOutline,
  searchOutline,
  timeOutline,
} from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import CapaDeReceita from '@/components/CapaDeReceita.vue';
import MarcaDoTopo from '@/components/MarcaDoTopo.vue';
import { iconeDaCozinha } from '@/dados/icones-da-cozinha';
import { usarTaxonomiaDaCozinha } from '@/composicoes/taxonomia-da-cozinha';
import {
  alternarSalva,
  listarEnsinos,
  listarReceitas,
  NOME_DA_ALERGIA,
  NOME_DA_DIFICULDADE,
  tomDaCategoria,
  type EnsinoDaLista,
  type ReceitaDaLista,
} from '@/servicos/cozinha';

const router = useRouter();

const destaques = ref<ReceitaDaLista[]>([]);
const ensinos = ref<EnsinoDaLista[]>([]);
const termo = ref('');
const carregando = ref(true);
const erro = ref('');

const { categorias, objetivos, carregar: carregarTaxonomia } = usarTaxonomiaDaCozinha();

onMounted(async () => {
  try {
    const [emDestaque, conteudos] = await Promise.all([
      listarReceitas({ destaque: true }),
      listarEnsinos(),
      carregarTaxonomia(),
    ]);
    destaques.value = emDestaque.receitas;
    ensinos.value = conteudos;
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir a Cozinha';
  } finally {
    carregando.value = false;
  }
});

/** Tocar numa categoria ou objetivo abre a lista já filtrada. */
function abrirReceitas(filtros: { categoria?: string; objetivo?: string; busca?: string }) {
  router.push({ path: '/tabs/cozinha/receitas', query: filtros });
}

function buscar() {
  const texto = termo.value.trim();
  if (texto.length >= 2) abrirReceitas({ busca: texto });
}

/**
 * COZ-03. O marcador muda na hora e volta atrás se a chamada falhar: esperar
 * o servidor para ver o efeito de um toque faz a tela parecer travada.
 */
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

function abrirReceita(id: string) {
  router.push(`/tabs/cozinha/receita/${id}`);
}

function abrirEnsino(id: string) {
  router.push(`/tabs/cozinha/ensino/${id}`);
}
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(20px + var(--ion-safe-area-top, 0px)) 18px 18px;
}

.topo {
  margin-bottom: 16px;
}

.titulo {
  margin: 0 0 2px;
  font-family: var(--life-serif);
  font-size: 1.7rem;
  line-height: 1.15;
  color: var(--life-azul-profundo);
}

.subtitulo {
  margin: 0;
  font-size: 0.92rem;
  color: var(--life-texto-medio);
}

.busca {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  padding: 12px 14px;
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

/* As seis gavetas */

.categorias {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 0 0 22px;
  padding: 0;
  list-style: none;
}

.categoria {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 15px 6px 13px;
  border: 0;
  border-radius: var(--life-raio);
  color: var(--life-azul-profundo);
  font-size: 1.5rem;
  cursor: pointer;
}

.categoria span {
  font-size: 0.76rem;
  text-align: center;
  line-height: 1.25;
}

/*
 * Cada gaveta tem seu tom, como no desenho de referência.
 *
 * O prefixo é `gaveta-` e não `tom-` de propósito: a capa da receita usa
 * `tom-creme`, `tom-verde` e companhia nos próprios estilos, e o elemento
 * raiz de um componente filho recebe também o escopo do pai — com o mesmo
 * nome, estas regras venciam as de lá e lavavam as capas.
 */
.gaveta-creme {
  background: #f2ece0;
}

.gaveta-verde {
  background: #e6ebe5;
}

.gaveta-rosa {
  background: #f2e6e6;
}

.gaveta-azul {
  background: #e4ebef;
}

/* Blocos */

.bloco {
  margin-bottom: 22px;
}

.bloco-topo {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.bloco-titulo {
  margin: 0 0 10px;
  font-family: var(--life-serif);
  font-size: 1.15rem;
  color: var(--life-azul-profundo);
}

.ver-todos {
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.82rem;
  cursor: pointer;
}

/* Para você hoje */

.destaques {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cartao {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cartao-capa {
  position: relative;
}

.abrir-capa {
  display: block;
  width: 100%;
  padding: 0;
  background: none;
  border: 0;
  cursor: pointer;
}

.salvar {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  padding: 0;
  background: rgba(255, 253, 250, 0.9);
  border: 0;
  border-radius: 50%;
  color: var(--life-texto-medio);
  font-size: 1rem;
  cursor: pointer;
}

.salvar.guardada {
  color: var(--life-verde);
}

.cartao-texto {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0;
  background: none;
  border: 0;
  text-align: left;
  cursor: pointer;
}

.selo {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  font-size: 0.7rem;
  line-height: 1.3;
  color: #8a5a20;
}

.cartao-titulo {
  margin-top: 3px;
  font-size: 0.86rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--life-texto);
}

.cartao-detalhe {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.76rem;
  color: var(--life-texto-suave);
}

.separa {
  margin-left: 4px;
}

.etiqueta {
  align-self: flex-start;
  margin-top: 2px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--life-ficha);
  font-size: 0.72rem;
  color: var(--life-verde-texto);
}

/* Objetivos */

.fichas {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ficha {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 8px;
  background: var(--life-ficha);
  border: 0;
  border-radius: 999px;
  color: var(--life-azul-profundo);
  font-size: 0.8rem;
  cursor: pointer;
}

/* Aprenda na cozinha */

.ensinos {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ensino {
  width: 100%;
  display: flex;
  gap: 12px;
  padding: 10px;
  background: var(--life-cartao);
  border: 0;
  border-radius: var(--life-raio);
  text-align: left;
  cursor: pointer;
}

.ensino-capa {
  flex: none;
  width: 86px;
}

.ensino-texto {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.ensino-texto strong {
  font-size: 0.92rem;
  color: var(--life-texto);
}

.detalhe {
  font-size: 0.8rem;
  line-height: 1.4;
  color: var(--life-texto-suave);
}

.recado {
  padding: 28px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
