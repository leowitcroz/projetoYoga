<template>
  <MolduraDaGestao titulo="Cozinha" :subtitulo="SUBTITULO">
    <ion-segment v-model="aba" class="abas">
      <ion-segment-button
        v-for="grupo in GRUPOS"
        :key="grupo.tipo"
        :value="grupo.tipo"
        :data-aba="grupo.tipo"
      >
        <ion-label>{{ grupo.titulo }}</ion-label>
      </ion-segment-button>
    </ion-segment>

    <div class="acrescentar">
      <CampoDeTexto
        v-model="nomeNovo"
        data-campo="novo-termo"
        :rotulo="`${grupoAtual.singular} novo`"
      />
      <ion-button size="small" data-acrescentar :disabled="trabalhando" @click="acrescentar">
        Acrescentar
      </ion-button>
    </div>

    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro" role="alert">{{ erro }}</p>

    <template v-else>
      <p v-if="falha" class="gestao-erro" role="alert">{{ falha }}</p>
      <p v-if="itens.length === 0" class="gestao-vazio">{{ grupoAtual.vazio }}</p>

      <ul class="lista">
        <li v-for="(termo, indice) in itens" :key="termo.id" class="termo" :data-termo="termo.id">
          <div class="sobre">
            <span data-principal class="nome">{{ termo.nome }}</span>
            <span class="detalhe">
              {{ termo.slug }} · {{ termo._count.receitas }}
              {{ termo._count.receitas === 1 ? 'receita' : 'receitas' }}
              <template v-if="termo.ativo === false"> · desativado</template>
            </span>
          </div>

          <div class="acoes">
            <button
              type="button"
              class="acao"
              data-subir
              :disabled="indice === 0 || trabalhando"
              :aria-label="`Subir ${termo.nome}`"
              @click="trocarOrdem(indice, indice - 1)"
            >
              ↑
            </button>
            <button
              type="button"
              class="acao"
              data-descer
              :disabled="indice === itens.length - 1 || trabalhando"
              :aria-label="`Descer ${termo.nome}`"
              @click="trocarOrdem(indice, indice + 1)"
            >
              ↓
            </button>
            <button
              type="button"
              class="acao"
              data-renomear
              :aria-label="`Renomear ${termo.nome}`"
              @click="abrirRenomeio(termo)"
            >
              Renomear
            </button>
            <button
              type="button"
              class="acao"
              data-alternar-ativo
              :disabled="trabalhando"
              :aria-label="
                termo.ativo === false ? `Ativar ${termo.nome}` : `Desativar ${termo.nome}`
              "
              @click="alternarAtivo(termo)"
            >
              {{ termo.ativo === false ? 'Ativar' : 'Desativar' }}
            </button>
            <button
              type="button"
              class="acao apagar"
              data-remover
              :aria-label="`Apagar ${termo.nome}`"
              @click="removendo = termo.id"
            >
              Apagar
            </button>
          </div>

          <div v-if="renomeando === termo.id" class="caixa">
            <p data-aviso-endereco class="aviso">
              O endereço do filtro nasce do nome: renomear muda o endereço, e um link antigo para
              este filtro deixa de abrir.
            </p>
            <CampoDeTexto v-model="nomeRenomeado" data-campo="renomeio" rotulo="Nome novo" />

            <div class="gestao-campo-grupo" data-campo="icone">
              <label class="gestao-rotulo" :for="`icone-${termo.id}`">Ícone</label>
              <select :id="`icone-${termo.id}`" v-model="iconeEscolhido" class="gestao-campo">
                <option value="">Folha (o padrão)</option>
                <option v-for="nome in ICONES" :key="nome" :value="nome">{{ nome }}</option>
              </select>
              <p class="aviso">
                É o desenho que aparece no chip do filtro, na aba Cozinha. Sem escolher, todos os
                termos ficam com a mesma folha.
              </p>
            </div>
            <ion-button
              size="small"
              data-confirmar-renomeio
              :disabled="trabalhando"
              @click="renomear(termo)"
            >
              Renomear
            </ion-button>
            <ion-button size="small" fill="clear" @click="renomeando = ''"
              >Deixar como está</ion-button
            >
          </div>

          <div v-if="removendo === termo.id" class="caixa">
            <p class="aviso">
              Apagar {{ termo.nome }}? Receita nenhuma é apagada, mas o filtro some do app. Se
              alguma receita usa este {{ grupoAtual.singular.toLowerCase() }}, a API recusa — nesse
              caso, desative em vez de apagar.
            </p>
            <ion-button
              size="small"
              data-confirmar-remocao
              :disabled="trabalhando"
              @click="remover(termo)"
            >
              Sim, apagar
            </ion-button>
            <ion-button size="small" fill="clear" @click="removendo = ''">Não</ion-button>
          </div>
        </li>
      </ul>
    </template>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton, IonLabel, IonSegment, IonSegmentButton } from '@ionic/vue';
import { computed, ref, watch } from 'vue';

import CampoDeTexto from '../componentes/CampoDeTexto.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import { usarLista } from '../carregamento';
import {
  ICONES,
  atualizarTermo,
  criarTermo,
  listarTermos,
  removerTermo,
  type TermoDaCozinha,
  type Vocabulario,
} from '../servicos/cozinha';

/**
 * Categorias e objetivos da Cozinha (F6.5.6 e F6.5.12, COZ-04).
 *
 * São dois vocabulários pequenos, e no painel antigo vinham empilhados na
 * mesma rolagem. No celular isso vira uma tela longa onde a segunda lista
 * mora fora do primeiro olhar, então aqui eles são duas abas.
 *
 * Apagar e renomear pedem confirmação na própria linha, não num `confirm` do
 * navegador: dentro do app em Capacitor aquele diálogo é um bloco do sistema,
 * fora da tela, e no celular a pessoa perde de vista o que estava apagando.
 *
 * Apagar termo em uso a API recusa com 409, e o que ela diz — quantas
 * receitas usam — é o que a pessoa precisa ler. Um "não foi possível"
 * genérico mandaria ela adivinhar.
 */
const SUBTITULO =
  'Os filtros que o aluno vê na aba Cozinha. O endereço de cada um nasce do nome, então renomear muda o filtro no app.';

const GRUPOS = [
  {
    tipo: 'categorias' as const,
    titulo: 'Categorias',
    singular: 'Categoria',
    vazio: 'Nenhuma categoria cadastrada. O app fica sem esse filtro até a primeira.',
  },
  {
    tipo: 'objetivos' as const,
    titulo: 'Objetivos',
    singular: 'Objetivo',
    vazio: 'Nenhum objetivo cadastrado. O app fica sem esse filtro até o primeiro.',
  },
];

const aba = ref<Vocabulario>('categorias');

const { itens, carregando, erro, recarregar } = usarLista<TermoDaCozinha>(() =>
  listarTermos(aba.value),
);

watch(aba, () => void recarregar());

const grupoAtual = computed(() => GRUPOS.find((opcao) => opcao.tipo === aba.value) ?? GRUPOS[0]!);

const nomeNovo = ref('');
const nomeRenomeado = ref('');
const iconeEscolhido = ref('');
const renomeando = ref('');
const removendo = ref('');
const trabalhando = ref(false);
/** O que deu errado numa ação, separado do erro de carregar a lista. */
const falha = ref('');

/** Roda a ação, guarda o motivo da recusa em português e recarrega. */
async function tentar(acao: () => Promise<unknown>): Promise<void> {
  trabalhando.value = true;
  falha.value = '';
  try {
    await acao();
  } catch (problema) {
    falha.value = problema instanceof Error ? problema.message : 'Não foi possível fazer isso';
  } finally {
    // Recarrega mesmo quando falhou: `trocarOrdem` manda dois PATCH, e se o
    // segundo cair o primeiro já foi aplicado. Sem este recarregamento a tela
    // segue mostrando uma ordem que o banco não tem, e quem reordenou não
    // descobre.
    await recarregar();
    trabalhando.value = false;
  }
}

async function acrescentar(): Promise<void> {
  const nome = nomeNovo.value.trim();
  if (!nome) {
    falha.value = `Escreva o nome ${aba.value === 'categorias' ? 'da categoria' : 'do objetivo'}.`;
    return;
  }

  // A ordem vai junto. O schema tem `ordem Int @default(0)`: sem ela, o termo
  // novo aparece na frente de todos no filtro do aluno, e dois criados
  // seguidos ficam ambos em 0 — aí as setas trocam 0 por 0 e não fazem nada.
  await tentar(() => criarTermo(aba.value, { nome, ordem: proximaOrdem() }));
  nomeNovo.value = '';
}

/** Depois do último: o maior `ordem` que existe, mais um. */
function proximaOrdem(): number {
  return itens.value.reduce((maior, termo) => Math.max(maior, termo.ordem), 0) + 1;
}

function abrirRenomeio(termo: TermoDaCozinha): void {
  renomeando.value = termo.id;
  removendo.value = '';
  nomeRenomeado.value = termo.nome;
  iconeEscolhido.value = termo.icone ?? '';
}

async function renomear(termo: TermoDaCozinha): Promise<void> {
  const nome = nomeRenomeado.value.trim();
  const icone = iconeEscolhido.value;
  const mudouNome = Boolean(nome) && nome !== termo.nome;
  const mudouIcone = icone !== (termo.icone ?? '');

  if (!mudouNome && !mudouIcone) {
    renomeando.value = '';
    return;
  }

  // Manda só o que mudou. O PATCH aceita campos soltos, e enviar o nome igual
  // de volta faria a API recalcular o endereço do filtro sem necessidade.
  const mudancas: { nome?: string; icone?: string } = {};
  if (mudouNome) mudancas.nome = nome;
  else if (mudouIcone) mudancas.nome = termo.nome;
  if (mudouIcone) mudancas.icone = icone;

  await tentar(() => atualizarTermo(aba.value, termo.id, mudancas));
  renomeando.value = '';
}

async function alternarAtivo(termo: TermoDaCozinha): Promise<void> {
  await tentar(() => atualizarTermo(aba.value, termo.id, { ativo: termo.ativo === false }));
}

/**
 * Trocar dois termos de lugar são dois pedidos, e a ordem é um número por
 * termo: mandar só um deixaria dois termos com a mesma ordem.
 */
async function trocarOrdem(de: number, para: number): Promise<void> {
  const aqui = itens.value[de];
  const ali = itens.value[para];
  if (!aqui || !ali) return;

  await tentar(async () => {
    await atualizarTermo(aba.value, aqui.id, { ordem: ali.ordem });
    await atualizarTermo(aba.value, ali.id, { ordem: aqui.ordem });
  });
}

async function remover(termo: TermoDaCozinha): Promise<void> {
  removendo.value = '';
  await tentar(() => removerTermo(aba.value, termo.id));
}
</script>

<style scoped>
.abas {
  margin-bottom: 14px;
  --background: transparent;
}

.acrescentar {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 18px;
}

.acrescentar > :first-child {
  flex: 1;
}

.lista {
  margin: 0;
  padding: 0 0 24px;
  list-style: none;
}

.termo {
  padding: 12px 0;
  border-bottom: 1px solid var(--life-borda);
}

.sobre {
  margin-bottom: 8px;
}

.nome {
  display: block;
  font-size: 0.95rem;
  color: var(--life-texto);
}

.detalhe {
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* 40px de altura é o alvo mínimo que o dedo acerta sem mirar. */
.acao {
  min-width: 40px;
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-superficie);
  color: var(--life-texto-suave);
  font-size: 0.82rem;
  cursor: pointer;
}

.acao[disabled] {
  opacity: 0.35;
  cursor: default;
}

.acao.apagar {
  color: var(--life-azul-profundo);
}

.caixa {
  margin-top: 10px;
  padding: 12px;
  border: 1px solid var(--life-atencao-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-atencao-fundo);
}

.aviso {
  margin: 0 0 8px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--life-texto);
}
</style>
