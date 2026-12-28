<template>
  <MolduraDaGestao
    :titulo="ehNova ? 'Nova trilha' : ficha.nome || 'Trilha'"
    voltar-para="/gestao/trilhas"
  >
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>

    <div v-else-if="semAcesso" class="gestao-vazio" data-sem-acesso>
      Esta trilha não é sua. Cada professor abre e edita só o que escreveu; quem publica para todo
      mundo é o master.
    </div>

    <template v-else>
      <SecaoDoFormulario titulo="A trilha" ajuda="O que o aluno lê antes de começar o caminho.">
        <CampoDeTexto
          v-model="ficha.nome"
          data-campo="nome"
          rotulo="Nome"
          obrigatorio
          :erro="erroDoNome"
        />

        <CampoDeTexto v-model="descricao" data-campo="descricao" rotulo="Descrição" :linhas="3" />

        <CampoDeTexto
          v-model="totalTexto"
          data-campo="total"
          rotulo="Número de aulas quando estiver pronta"
          obrigatorio
          :erro="erroDoTotal"
        />

        <div class="gestao-campo-grupo" data-pre-requisito>
          <label class="gestao-rotulo" for="pre-requisito">Pré-requisito</label>
          <select id="pre-requisito" v-model="preRequisitoId" class="gestao-campo">
            <option value="">Nenhum: abre sozinha</option>
            <option v-for="opcao in preRequisitos" :key="opcao.id" :value="opcao.id">
              {{ opcao.nome }}
            </option>
          </select>
          <p class="porque">
            Trilha que convém ter sido feita antes desta. Uma trilha não pode depender de si mesma:
            ninguém conseguiria começá-la.
          </p>
        </div>
      </SecaoDoFormulario>

      <p v-if="erro" class="gestao-erro" role="alert" data-erro>{{ erro }}</p>
      <p v-if="recado" class="recado">{{ recado }}</p>

      <div class="rodape">
        <ion-button expand="block" data-salvar :disabled="salvando" @click="salvar">
          {{ ehNova ? 'Criar trilha' : 'Salvar alterações' }}
        </ion-button>
      </div>

      <!-- As aulas só existem depois que a trilha existe. -->
      <SecaoDoFormulario
        v-if="!ehNova"
        titulo="Aulas, na ordem"
        ajuda="Esta lista é a ordem. Quem terminou a aula 2 recebe a 3 com preferência na recomendação do dia, então a numeração não tem buraco: ela é refeita a cada mudança."
      >
        <p class="contagem" :class="{ completa: aulas.length >= ficha.totalAulas }">
          {{ aulas.length }} de {{ ficha.totalAulas }}
        </p>

        <p v-for="problema in problemas" :key="problema" class="pendencia">{{ problema }}</p>

        <ol v-if="aulas.length > 0" class="lista">
          <li v-for="(item, indice) in aulas" :key="item.id" class="aula" data-aula>
            <div class="sobre">
              <span class="posicao">{{ indice + 1 }}</span>
              <div class="texto">
                <strong data-titulo-da-aula>{{ item.titulo }}</strong>
                <span class="detalhe">
                  {{ item.modalidade }} · {{ item.duracaoMin }} min ·
                  {{ NOME_DO_STATUS[item.status] }}
                </span>
              </div>
            </div>

            <div class="mover">
              <button
                type="button"
                class="mover-botao"
                data-subir
                :disabled="indice === 0"
                :aria-label="`Subir ${item.titulo}`"
                @click="mover(indice, indice - 1)"
              >
                ↑
              </button>
              <button
                type="button"
                class="mover-botao"
                data-descer
                :disabled="indice === aulas.length - 1"
                :aria-label="`Descer ${item.titulo}`"
                @click="mover(indice, indice + 1)"
              >
                ↓
              </button>
              <button
                type="button"
                class="mover-botao"
                data-tirar
                :aria-label="`Tirar ${item.titulo} da trilha`"
                @click="tirar(indice)"
              >
                ×
              </button>
            </div>
          </li>
        </ol>
        <p v-else class="gestao-vazio">Nenhuma aula nesta trilha ainda.</p>

        <p v-if="erroDaOrdem" class="gestao-erro" role="alert">{{ erroDaOrdem }}</p>

        <div v-if="ordemMudou" class="aviso-ordem">
          <p>A ordem mudou e ainda não foi salva.</p>
          <ion-button size="small" data-salvar-ordem :disabled="salvandoOrdem" @click="salvarOrdem">
            {{ salvandoOrdem ? 'Salvando…' : 'Salvar a ordem' }}
          </ion-button>
        </div>

        <div class="gestao-campo-grupo">
          <label class="gestao-rotulo" for="acrescentar">Acrescentar prática</label>
          <select id="acrescentar" v-model="escolhida" class="gestao-campo">
            <option value="">Escolha uma prática avulsa…</option>
            <option v-for="livre in disponiveis" :key="livre.id" :value="livre.id">
              {{ livre.titulo }} ({{ livre.duracaoMin }} min)
            </option>
          </select>
          <p class="porque">
            Só aparecem práticas que não estão em nenhuma trilha. Para tirar uma de outra trilha,
            abra aquela trilha primeiro.
          </p>
          <ion-button
            size="small"
            fill="outline"
            data-acrescentar
            :disabled="!escolhida"
            @click="acrescentar"
          >
            Acrescentar
          </ion-button>
        </div>
      </SecaoDoFormulario>
    </template>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import CampoDeTexto from '../componentes/CampoDeTexto.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import SecaoDoFormulario from '../componentes/SecaoDoFormulario.vue';
import { NOME_DO_STATUS } from '../servicos/conteudos';
import {
  atualizarTrilha,
  buscarTrilha,
  criarTrilha,
  definirOrdem,
  fichaDeTrilhaEmBranco,
  listarPreRequisitos,
  type AulaDaTrilha,
  type FichaDaTrilha,
  type TrilhaCompleta,
  type TrilhaResumida,
} from '../servicos/trilhas';
import { ErroDaApi } from '@/servicos/api';

/**
 * A ficha da trilha no celular (F6.5.9, ADM-05).
 *
 * A diferença de fundo em relação ao painel é a reordenação. Lá a ordem se
 * mudava arrastando a linha com o mouse; aqui, por botão. Arrastar com o dedo
 * dentro de uma lista que também rola é a interação que mais falha no
 * celular: o gesto que queria mover a aula rola a tela, e o que queria rolar
 * move a aula — e a ordem da trilha é justamente o que o motor usa para
 * oferecer a aula seguinte a quem terminou a anterior.
 *
 * A ordem na tela não vai sozinha para a API. Mover três aulas seriam três
 * pedidos numa conexão de celular, e um deles falhando deixaria a trilha numa
 * ordem que ninguém escolheu. Mexe-se à vontade e salva-se uma vez.
 */
const rota = useRoute();
const router = useRouter();

const idAtual = ref(String(rota.params.id ?? ''));
const ehNova = computed(() => idAtual.value === '');

const ficha = ref<FichaDaTrilha>(fichaDeTrilhaEmBranco());
const descricao = ref('');
const preRequisitoId = ref('');
const aulas = ref<AulaDaTrilha[]>([]);
const disponiveis = ref<AulaDaTrilha[]>([]);
const preRequisitosDaApi = ref<TrilhaResumida[]>([]);
const problemas = ref<string[]>([]);
const escolhida = ref('');

const carregando = ref(false);
const salvando = ref(false);
const salvandoOrdem = ref(false);
const semAcesso = ref(false);
const erro = ref('');
const erroDaOrdem = ref('');
const recado = ref('');
const erroDoNome = ref('');
const erroDoTotal = ref('');

/**
 * Uma trilha que depende de si mesma nunca abre para ninguém. A API já tira
 * a própria da lista; a tela tira de novo porque o custo de errar aqui é uma
 * trilha permanentemente trancada.
 */
const preRequisitos = computed(() =>
  preRequisitosDaApi.value.filter((opcao) => opcao.id !== idAtual.value),
);

/** A ordem que o servidor tem, para saber se a tela se afastou dela. */
const ordemSalva = ref<string[]>([]);
const ordemMudou = computed(
  () => aulas.value.map((item) => item.id).join(',') !== ordemSalva.value.join(','),
);

const totalTexto = computed({
  get: () => (ficha.value.totalAulas ? String(ficha.value.totalAulas) : ''),
  set: (valor: string) => {
    ficha.value.totalAulas = Number(valor) || 0;
  },
});

onMounted(async () => {
  try {
    preRequisitosDaApi.value = await listarPreRequisitos(ehNova.value ? undefined : idAtual.value);
  } catch {
    // A lista de pré-requisitos é conveniência: sem ela a ficha se preenche.
    preRequisitosDaApi.value = [];
  }

  if (!ehNova.value) await carregar(idAtual.value);
});

async function carregar(id: string): Promise<void> {
  carregando.value = true;
  try {
    aplicar(await buscarTrilha(id));
  } catch (problema) {
    if (problema instanceof ErroDaApi && (problema.status === 403 || problema.status === 404)) {
      semAcesso.value = true;
    } else {
      erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir a trilha';
    }
  } finally {
    carregando.value = false;
  }
}

function aplicar(trilha: TrilhaCompleta): void {
  ficha.value = {
    nome: trilha.nome,
    totalAulas: trilha.totalAulas,
  };
  descricao.value = trilha.descricao ?? '';
  preRequisitoId.value = trilha.preRequisitoId ?? '';
  aulas.value = [...trilha.aulas];
  disponiveis.value = [...trilha.disponiveis];
  problemas.value = trilha.problemas;
  ordemSalva.value = trilha.aulas.map((item) => item.id);
}

function paraEnvio(): FichaDaTrilha {
  const copia: FichaDaTrilha = {
    nome: ficha.value.nome.trim(),
    totalAulas: ficha.value.totalAulas,
  };
  if (descricao.value.trim()) copia.descricao = descricao.value.trim();
  if (preRequisitoId.value) copia.preRequisitoId = preRequisitoId.value;
  return copia;
}

function conferir(): boolean {
  erroDoNome.value = ficha.value.nome.trim() === '' ? 'A trilha precisa de um nome.' : '';
  erroDoTotal.value =
    ficha.value.totalAulas >= 2
      ? ''
      : 'Uma trilha tem pelo menos duas aulas. Com uma só, é prática avulsa.';
  return erroDoNome.value === '' && erroDoTotal.value === '';
}

async function salvar(): Promise<void> {
  if (!conferir()) return;

  salvando.value = true;
  erro.value = '';
  recado.value = '';
  try {
    if (ehNova.value) {
      const criada = await criarTrilha(paraEnvio());
      idAtual.value = criada.id;
      await router.replace(`/gestao/trilhas/${criada.id}`);
      await carregar(criada.id);
      recado.value = 'Trilha criada. Agora acrescente as aulas.';
    } else {
      await atualizarTrilha(idAtual.value, paraEnvio());
      recado.value = 'Alterações salvas.';
    }
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}

function mover(de: number, para: number): void {
  if (para < 0 || para >= aulas.value.length) return;

  const lista = [...aulas.value];
  const [item] = lista.splice(de, 1);
  if (!item) return;

  lista.splice(para, 0, item);
  aulas.value = lista;
}

function tirar(indice: number): void {
  const lista = [...aulas.value];
  const [saiu] = lista.splice(indice, 1);
  if (!saiu) return;

  aulas.value = lista;
  disponiveis.value = [...disponiveis.value, saiu];
}

function acrescentar(): void {
  const item = disponiveis.value.find((livre) => livre.id === escolhida.value);
  if (!item) return;

  aulas.value = [...aulas.value, item];
  disponiveis.value = disponiveis.value.filter((livre) => livre.id !== item.id);
  escolhida.value = '';
}

async function salvarOrdem(): Promise<void> {
  salvandoOrdem.value = true;
  erroDaOrdem.value = '';
  try {
    aplicar(
      await definirOrdem(
        idAtual.value,
        aulas.value.map((item) => item.id),
      ),
    );
    recado.value = 'Ordem salva.';
  } catch (problema) {
    erroDaOrdem.value =
      problema instanceof Error ? problema.message : 'Não foi possível salvar a ordem';
  } finally {
    salvandoOrdem.value = false;
  }
}
</script>

<style scoped>
.gestao-campo-grupo {
  margin-bottom: 14px;
}

.porque {
  margin: 6px 0 8px;
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.recado {
  margin: 10px 0;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}

.rodape {
  margin-bottom: 24px;
}

.contagem {
  display: inline-block;
  margin: 0 0 12px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--life-creme);
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.contagem.completa {
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
}

.pendencia {
  margin: 0 0 8px;
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.lista {
  margin: 0 0 14px;
  padding: 0;
  list-style: none;
}

.aula {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--life-borda);
}

.aula:last-child {
  border-bottom: 0;
}

.sobre {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.posicao {
  flex: none;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
  font-size: 0.78rem;
  font-weight: 600;
}

.texto {
  min-width: 0;
}

.texto strong {
  display: block;
  font-size: 0.9rem;
  color: var(--life-texto);
}

.detalhe {
  font-size: 0.76rem;
  color: var(--life-texto-suave);
}

.mover {
  flex: none;
  display: flex;
  gap: 4px;
}

/* 40px é o alvo mínimo que o dedo acerta sem mirar. */
.mover-botao {
  width: 40px;
  height: 40px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-superficie);
  color: var(--life-texto-suave);
  font-size: 1rem;
  cursor: pointer;
}

.mover-botao[disabled] {
  opacity: 0.35;
  cursor: default;
}

.aviso-ordem {
  margin: 0 0 14px;
  padding: 12px 14px;
  border-radius: var(--life-raio-pequeno);
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
}

.aviso-ordem p {
  margin: 0 0 8px;
  font-size: 0.82rem;
  color: var(--life-texto);
}
</style>
