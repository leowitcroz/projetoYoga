<template>
  <section>
    <header class="topo">
      <div>
        <h1 class="titulo">Cozinha: categorias e objetivos</h1>
        <p class="subtitulo">
          São os filtros que o aluno vê na aba Cozinha. O endereço de cada um (o
          <em>slug</em>) nasce do nome, então renomear muda o filtro no app. Para aposentar um
          termo, desative em vez de apagar: as receitas que já o usam continuam de pé.
        </p>
      </div>
    </header>

    <p v-if="recado" class="recado aviso">{{ recado }}</p>

    <div v-for="grupo in GRUPOS" :key="grupo.tipo" class="grupo">
      <div class="cabecalho">
        <h2 class="grupo-titulo">{{ grupo.titulo }}</h2>
        <button type="button" class="botao" @click="abrirNovo(grupo.tipo)">
          + {{ grupo.rotuloNovo }}
        </button>
      </div>

      <form v-if="novo === grupo.tipo" class="ficha" @submit.prevent="salvarNovo(grupo.tipo)">
        <label class="campo">
          <span>Nome</span>
          <input v-model="rascunho.nome" type="text" maxlength="40" required />
        </label>
        <label class="campo">
          <span>Ícone</span>
          <select v-model="rascunho.icone">
            <option v-for="icone in ICONES" :key="icone" :value="icone">{{ icone }}</option>
          </select>
        </label>
        <label class="campo estreito">
          <span>Ordem</span>
          <input v-model.number="rascunho.ordem" type="number" min="0" max="999" />
        </label>
        <div class="botoes">
          <button type="submit" class="botao" :disabled="salvando">Salvar</button>
          <button type="button" class="link" @click="novo = null">Cancelar</button>
        </div>
      </form>

      <p v-if="carregando" class="recado">Carregando...</p>
      <p v-else-if="lista(grupo.tipo).length === 0" class="recado">
        Nenhum termo cadastrado. O app fica sem esse filtro até o primeiro.
      </p>

      <table v-else class="tabela">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Endereço</th>
            <th>Ícone</th>
            <th>Ordem</th>
            <th>Receitas</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="termo in lista(grupo.tipo)" :key="termo.id" :class="{ parado: !termo.ativo }">
            <td>
              <input
                v-if="editando === termo.id"
                v-model="rascunho.nome"
                type="text"
                maxlength="40"
              />
              <template v-else>
                <strong>{{ termo.nome }}</strong>
                <span v-if="!termo.ativo" class="detalhe">Desativado: o app não oferece</span>
              </template>
            </td>
            <td class="detalhe">{{ termo.slug }}</td>
            <td>
              <select v-if="editando === termo.id" v-model="rascunho.icone">
                <option v-for="icone in ICONES" :key="icone" :value="icone">{{ icone }}</option>
              </select>
              <span v-else class="detalhe">{{ termo.icone ?? '—' }}</span>
            </td>
            <td>
              <input
                v-if="editando === termo.id"
                v-model.number="rascunho.ordem"
                type="number"
                min="0"
                max="999"
                class="numero"
              />
              <span v-else>{{ termo.ordem }}</span>
            </td>
            <td>
              <span class="contagem" :class="{ vazia: termo._count.receitas === 0 }">
                {{ termo._count.receitas }}
              </span>
            </td>
            <td class="acoes">
              <template v-if="editando === termo.id">
                <button
                  type="button"
                  class="link"
                  :disabled="salvando"
                  @click="salvarEdicao(grupo.tipo, termo)"
                >
                  Salvar
                </button>
                <button type="button" class="link" @click="editando = null">Cancelar</button>
              </template>
              <template v-else>
                <button type="button" class="link" @click="abrirEdicao(termo)">Editar</button>
                <button type="button" class="link" @click="alternarAtivo(grupo.tipo, termo)">
                  {{ termo.ativo ? 'Desativar' : 'Reativar' }}
                </button>
                <button
                  type="button"
                  class="link perigo"
                  :disabled="termo._count.receitas > 0"
                  :title="
                    termo._count.receitas > 0
                      ? 'Em uso por receitas. Desative em vez de apagar.'
                      : ''
                  "
                  @click="apagar(grupo.tipo, termo)"
                >
                  Apagar
                </button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import {
  atualizarTermo,
  criarTermo,
  ICONES,
  listarTermos,
  removerTermo,
  type TermoDaCozinha,
  type Vocabulario,
} from '../servicos/cozinha.js';

const GRUPOS = [
  { tipo: 'categorias' as const, titulo: 'Categorias', rotuloNovo: 'Nova categoria' },
  { tipo: 'objetivos' as const, titulo: 'Objetivos', rotuloNovo: 'Novo objetivo' },
];

const categorias = ref<TermoDaCozinha[]>([]);
const objetivos = ref<TermoDaCozinha[]>([]);
const carregando = ref(true);
const salvando = ref(false);
const recado = ref('');

/** Que linha está aberta para edição, e que grupo está abrindo um termo novo. */
const editando = ref<string | null>(null);
const novo = ref<Vocabulario | null>(null);
const rascunho = reactive({ nome: '', icone: 'leaf-outline', ordem: 0 });

function lista(tipo: Vocabulario) {
  return tipo === 'categorias' ? categorias.value : objetivos.value;
}

onMounted(recarregar);

async function recarregar() {
  carregando.value = true;
  try {
    const [vindas, vindos] = await Promise.all([
      listarTermos('categorias'),
      listarTermos('objetivos'),
    ]);
    categorias.value = vindas;
    objetivos.value = vindos;
  } catch (problema) {
    recado.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
  } finally {
    carregando.value = false;
  }
}

function abrirNovo(tipo: Vocabulario) {
  editando.value = null;
  novo.value = tipo;
  Object.assign(rascunho, { nome: '', icone: 'leaf-outline', ordem: proximaOrdem(tipo) });
}

/** O termo novo entra no fim da lista, não disputando posição com os de cima. */
function proximaOrdem(tipo: Vocabulario) {
  return lista(tipo).reduce((maior, termo) => Math.max(maior, termo.ordem), 0) + 1;
}

function abrirEdicao(termo: TermoDaCozinha) {
  novo.value = null;
  editando.value = termo.id;
  Object.assign(rascunho, {
    nome: termo.nome,
    icone: termo.icone ?? 'leaf-outline',
    ordem: termo.ordem,
  });
}

async function salvarNovo(tipo: Vocabulario) {
  await tentar(async () => {
    await criarTermo(tipo, { ...rascunho });
    novo.value = null;
  });
}

async function salvarEdicao(tipo: Vocabulario, termo: TermoDaCozinha) {
  await tentar(async () => {
    await atualizarTermo(tipo, termo.id, { ...rascunho });
    editando.value = null;
  });
}

function alternarAtivo(tipo: Vocabulario, termo: TermoDaCozinha) {
  return tentar(() => atualizarTermo(tipo, termo.id, { ativo: !termo.ativo }));
}

async function apagar(tipo: Vocabulario, termo: TermoDaCozinha) {
  const rotulo = tipo === 'categorias' ? 'a categoria' : 'o objetivo';
  if (!window.confirm(`Apagar ${rotulo} "${termo.nome}"?`)) return;
  await tentar(() => removerTermo(tipo, termo.id));
}

/** Toda ação segue o mesmo roteiro: tenta, recarrega, e conta o que deu errado. */
async function tentar(acao: () => Promise<unknown>) {
  salvando.value = true;
  recado.value = '';
  try {
    await acao();
    await recarregar();
  } catch (problema) {
    recado.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}
</script>

<style scoped>
.topo {
  margin-bottom: 20px;
}

.titulo {
  margin: 0 0 4px;
  font-size: 1.5rem;
  color: var(--azul-profundo);
}

.subtitulo {
  margin: 0;
  max-width: 44rem;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--texto-suave);
}

.grupo {
  margin-bottom: 32px;
}

.cabecalho {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.grupo-titulo {
  margin: 0;
  font-size: 1.05rem;
  color: var(--azul-profundo);
}

.ficha {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 12px;
  padding: 14px;
  background: #f7fafb;
  border: 1px solid var(--borda);
  border-radius: 12px;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.78rem;
  color: var(--texto-suave);
}

.campo.estreito {
  width: 90px;
}

.campo input,
.campo select,
.tabela input,
.tabela select {
  padding: 8px 10px;
  font: inherit;
  font-size: 0.88rem;
  color: var(--texto);
  background: #fff;
  border: 1px solid var(--borda);
  border-radius: 8px;
}

.numero {
  width: 70px;
}

.botoes {
  display: flex;
  align-items: center;
  gap: 10px;
}

.botao {
  flex: none;
  padding: 10px 16px;
  background: var(--azul);
  color: #fff;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.botao:disabled {
  opacity: 0.6;
  cursor: default;
}

.tabela {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
  border: 1px solid var(--borda);
  border-radius: 12px;
  overflow: hidden;
}

th,
td {
  padding: 12px 14px;
  text-align: left;
  font-size: 0.88rem;
  border-bottom: 1px solid var(--borda);
}

th {
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
  background: #f7fafb;
}

tbody tr:last-child td {
  border-bottom: 0;
}

tr.parado td strong {
  color: var(--texto-suave);
}

td strong {
  display: block;
  color: var(--texto);
}

.detalhe {
  display: block;
  margin-top: 2px;
  font-size: 0.78rem;
  color: var(--texto-suave);
}

.contagem {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.76rem;
  background: #e6efea;
  color: var(--verde);
}

.contagem.vazia {
  background: #f0f2f3;
  color: var(--texto-suave);
}

.acoes {
  text-align: right;
  white-space: nowrap;
}

.link {
  margin-left: 10px;
  padding: 0;
  background: none;
  border: 0;
  font: inherit;
  font-size: 0.85rem;
  color: var(--azul);
  text-decoration: none;
  cursor: pointer;
}

.link:disabled {
  color: var(--texto-suave);
  cursor: default;
}

.link.perigo:not(:disabled) {
  color: #a3382f;
}

.recado {
  margin: 10px 0;
  font-size: 0.88rem;
  color: var(--texto-suave);
}

.recado.aviso {
  padding: 10px 14px;
  background: #fdf1e0;
  color: #8a5a20;
  border-radius: 8px;
}
</style>
