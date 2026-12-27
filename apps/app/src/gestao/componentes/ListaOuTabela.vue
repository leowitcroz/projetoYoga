<template>
  <div v-if="linhas.length === 0" class="gestao-vazio" data-vazio>
    {{ vazio ?? 'Nada por aqui ainda.' }}
  </div>

  <template v-else>
    <!-- Celular: um cartão por linha. -->
    <ul class="cartoes">
      <li v-for="(linha, i) in linhas" :key="chaveDaLinha(linha, i)">
        <button type="button" class="gestao-cartao" data-linha @click="emit('abrir', linha)">
          <strong data-principal>{{ texto(linha, colunaPrincipal) }}</strong>
          <span v-for="coluna in colunasDeApoio" :key="coluna.chave" class="apoio">
            <span class="rotulo">{{ coluna.rotulo }}</span>
            <span>{{ texto(linha, coluna) }}</span>
          </span>
        </button>
      </li>
    </ul>

    <!-- Computador: a mesma informação em tabela, a partir de 1024px. -->
    <table class="gestao-tabela tabela">
      <thead>
        <tr>
          <th v-for="coluna in colunas" :key="coluna.chave" scope="col">{{ coluna.rotulo }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(linha, i) in linhas"
          :key="chaveDaLinha(linha, i)"
          class="linha"
          data-linha-tabela
          @click="emit('abrir', linha)"
        >
          <td v-for="coluna in colunas" :key="coluna.chave">{{ texto(linha, coluna) }}</td>
        </tr>
      </tbody>
    </table>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/**
 * Uma lista da gestão, nas duas formas (F6.5.5).
 *
 * Tabela não vira celular por CSS: em 390px as sete colunas de uma lista do
 * painel viram um amontoado ilegível. Aqui a mesma informação é desenhada
 * duas vezes e o CSS escolhe — no celular, cartões com a coluna principal
 * como título; a partir de 1024px, a tabela.
 *
 * Desenhar as duas, em vez de trocar por `window.innerWidth`, é o que deixa
 * o teste de unidade alcançar as duas sem navegador.
 */
export interface ColunaDaLista {
  chave: string;
  rotulo: string;
  /** A que vira título do cartão. Sem nenhuma marcada, vale a primeira. */
  principal?: boolean;
  /** Como mostrar o valor cru. Sem isto, vale o próprio valor. */
  formato?: (valor: unknown) => string;
}

const props = defineProps<{
  colunas: ColunaDaLista[];
  linhas: Record<string, unknown>[];
  vazio?: string;
}>();

const emit = defineEmits<{ abrir: [linha: Record<string, unknown>] }>();

const colunaPrincipal = computed(
  () => props.colunas.find((coluna) => coluna.principal) ?? props.colunas[0],
);

const colunasDeApoio = computed(() =>
  props.colunas.filter((coluna) => coluna !== colunaPrincipal.value),
);

function texto(linha: Record<string, unknown>, coluna?: ColunaDaLista): string {
  if (!coluna) return '';
  const valor = linha[coluna.chave];
  if (coluna.formato) return coluna.formato(valor);
  return valor === null || valor === undefined ? '—' : String(valor);
}

/** `id` quando houver; o índice é só o chão para listas sem identidade. */
function chaveDaLinha(linha: Record<string, unknown>, i: number): string {
  return typeof linha.id === 'string' ? linha.id : String(i);
}
</script>

<style scoped>
.cartoes {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.gestao-cartao {
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
}

.gestao-cartao strong {
  font-size: 0.95rem;
}

.apoio {
  display: flex;
  gap: 6px;
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}

.apoio .rotulo {
  font-weight: 600;
}

.tabela {
  display: none;
}

.linha {
  cursor: pointer;
}

@media (min-width: 1024px) {
  .cartoes {
    display: none;
  }

  .tabela {
    display: table;
  }
}
</style>
