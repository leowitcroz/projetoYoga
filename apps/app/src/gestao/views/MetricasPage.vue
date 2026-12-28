<template>
  <MolduraDaGestao
    titulo="Métricas"
    :subtitulo="`Os últimos ${metricas?.janelaDias ?? 30} dias. Números agregados: nenhuma linha aqui descreve uma pessoa.`"
  >
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-vazio" data-erro>{{ erro }}</p>
    <p
      v-else-if="metricas && !metricas.agregacaoSuficiente"
      class="gestao-vazio"
      data-sem-agregacao
    >
      {{ RECORTE_PEQUENO }}
    </p>

    <div v-else-if="metricas" class="cartoes">
      <article class="cartao" data-metrica="taxaDeConclusao">
        <h2>Taxa de conclusão</h2>
        <p class="pergunta">{{ PERGUNTAS.taxaDeConclusao }}</p>
        <p class="numero">
          {{ metricas.taxaDeConclusao.concluidas }}
          <small>de {{ metricas.taxaDeConclusao.iniciadas }} iniciadas</small>
        </p>
      </article>

      <article class="cartao" data-metrica="trocaDeRecomendacao">
        <h2>Troca de recomendação</h2>
        <p class="pergunta">{{ PERGUNTAS.trocaDeRecomendacao }}</p>
        <p class="numero">
          {{ metricas.trocaDeRecomendacao.trocadas }}
          <small>de {{ metricas.trocaDeRecomendacao.recomendadas }} recomendações</small>
        </p>
        <p class="nota">O app ainda não registra troca; a coluna existe e espera o botão.</p>
      </article>

      <article class="cartao" data-metrica="conclusaoPorDuracao">
        <h2>Conclusão por duração</h2>
        <p class="pergunta">{{ PERGUNTAS.conclusaoPorDuracao }}</p>
        <ul v-if="metricas.conclusaoPorDuracao.length > 0">
          <li v-for="item in metricas.conclusaoPorDuracao" :key="item.faixa">
            {{ item.faixa }} min — {{ item.concluidas }}
          </li>
        </ul>
        <p v-else class="nota">{{ SEM_AGREGACAO }}</p>
      </article>

      <article class="cartao" data-metrica="retornoSemanal">
        <h2>Retorno semanal</h2>
        <p class="pergunta">{{ PERGUNTAS.retornoSemanal }}</p>
        <ul v-if="metricas.retornoSemanal.length > 0">
          <li v-for="item in metricas.retornoSemanal" :key="item.semana">
            {{ item.semana }} — {{ item.alunos }} alunos
          </li>
        </ul>
        <p v-else class="nota">Sem prática registrada no período.</p>
      </article>

      <article class="cartao" data-metrica="avancoEmTrilhas">
        <h2>Avanço em trilhas</h2>
        <p class="pergunta">{{ PERGUNTAS.avancoEmTrilhas }}</p>
        <ul v-if="metricas.avancoEmTrilhas.length > 0">
          <li v-for="item in metricas.avancoEmTrilhas" :key="item.trilhaId">
            {{ item.titulo }} — {{ item.alunosQueAvancaram }} passaram da primeira
          </li>
        </ul>
        <p v-else class="nota">{{ SEM_AGREGACAO }}</p>
      </article>

      <article class="cartao" data-metrica="feedbackDeIntensidade">
        <h2>Feedback de intensidade</h2>
        <p class="pergunta">{{ PERGUNTAS.feedbackDeIntensidade }}</p>
        <ul>
          <li>Leve demais — {{ metricas.feedbackDeIntensidade.leveDemais }}</li>
          <li>Na medida — {{ metricas.feedbackDeIntensidade.naMedida }}</li>
          <li>Pesada demais — {{ metricas.feedbackDeIntensidade.pesadaDemais }}</li>
        </ul>
      </article>

      <article class="cartao" data-metrica="usoPorHorario">
        <h2>Uso por horário</h2>
        <p class="pergunta">{{ PERGUNTAS.usoPorHorario }}</p>
        <ul v-if="metricas.usoPorHorario.length > 0">
          <li v-for="item in metricas.usoPorHorario" :key="item.faixa">
            {{ PERIODOS[item.faixa] }} — {{ item.praticas }}
          </li>
        </ul>
        <p v-else class="nota">Sem prática registrada no período.</p>
      </article>

      <article class="cartao" data-metrica="consumoCruzado">
        <h2>Consumo cruzado</h2>
        <p class="pergunta">{{ PERGUNTAS.consumoCruzado }}</p>
        <ul>
          <li>Praticaram — {{ metricas.consumoCruzado.praticou }}</li>
          <li>Também assistiram a uma aula — {{ metricas.consumoCruzado.tambemAprendeu }}</li>
          <li>Também salvaram uma receita — {{ metricas.consumoCruzado.tambemCozinhou }}</li>
        </ul>
      </article>
    </div>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import { PERGUNTAS, PERIODOS, buscarMetricas, type Metricas } from '../servicos/metricas';

/**
 * ADM-09 — as oito métricas da seção 1, agora no celular (F6.5.11).
 *
 * Um cartão por métrica, empilhados: a grade do painel virava duas colunas
 * espremidas num aparelho de 390px, e número espremido é número lido errado.
 *
 * Cada cartão traz a pergunta que a métrica responde, porque o número sozinho
 * não diz o que fazer com ele. Quando uma métrica por conteúdo não aparece,
 * a tela explica **por que** não aparece: faltar gente é diferente de não ter
 * acontecido nada, e um espaço vazio não distingue os dois.
 */

/**
 * O recado de quando o recorte inteiro é pequeno demais.
 *
 * Com menos de cinco alunos, o total de conclusões, a faixa de horário e o
 * consumo cruzado descrevem uma pessoa cada um. Mostrar "0 de 0" embaixo da
 * promessa do cabeçalho seria trocar um número falso por outro.
 */
const RECORTE_PEQUENO =
  'Ainda não há alunos suficientes nos seus conteúdos para métrica agregada. A partir de 5 alunos distintos no período, os números aparecem aqui.';

const SEM_AGREGACAO =
  'Nenhum conteúdo com alunos suficientes no período. Métrica por conteúdo só aparece com 5 ou mais alunos distintos, para não descrever uma pessoa.';

const metricas = ref<Metricas | null>(null);
const carregando = ref(true);
const erro = ref('');

onMounted(async () => {
  try {
    metricas.value = await buscarMetricas();
  } catch {
    erro.value = 'Não conseguimos carregar as métricas agora.';
  } finally {
    carregando.value = false;
  }
});
</script>

<style scoped>
.cartoes {
  display: grid;
  gap: 12px;
  padding-bottom: 24px;
}

.cartao {
  padding: 16px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  background: var(--life-cartao);
}

.cartao h2 {
  margin: 0;
  font-family: var(--life-serif);
  font-size: 1.05rem;
  color: var(--life-texto);
}

.pergunta {
  margin: 4px 0 12px;
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.numero {
  margin: 0;
  font-size: 1.9rem;
  font-weight: 600;
  color: var(--life-verde-texto);
}

.numero small {
  display: block;
  margin-top: 2px;
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--life-texto-suave);
}

.cartao ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.cartao li {
  padding: 6px 0;
  font-size: 0.88rem;
  color: var(--life-texto);
  border-bottom: 1px solid var(--life-borda);
}

.cartao li:last-child {
  border-bottom: 0;
}

.nota {
  margin: 8px 0 0;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--life-texto-suave);
}
</style>
