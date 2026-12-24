<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <header class="topo">
          <h1 class="titulo">Como foi a prática?</h1>
          <p class="chamada">
            Suas respostas ajustam as próximas recomendações. Responder é opcional — pule à vontade.
          </p>
        </header>

        <section class="bloco">
          <h2 class="bloco-titulo">A intensidade</h2>
          <ul class="opcoes tres">
            <li v-for="opcao in INTENSIDADES" :key="opcao.valor">
              <button
                type="button"
                class="opcao"
                :class="{ escolhida: intensidade === opcao.valor }"
                :data-opcao="opcao.valor"
                @click="alternarIntensidade(opcao.valor)"
              >
                {{ opcao.rotulo }}
              </button>
            </li>
          </ul>
        </section>

        <section class="bloco">
          <h2 class="bloco-titulo">A prática em si</h2>
          <ul class="opcoes uma">
            <li>
              <button
                type="button"
                class="opcao"
                :class="{ escolhida: gostou === true }"
                data-opcao="gostei"
                @click="alternarGostei()"
              >
                Gostei
              </button>
            </li>
          </ul>
        </section>

        <section class="bloco">
          <h2 class="bloco-titulo">Como você está agora, em relação a antes</h2>
          <ul class="opcoes tres">
            <li v-for="opcao in COMPARACOES" :key="opcao.valor">
              <button
                type="button"
                class="opcao"
                :class="{ escolhida: comparacao === opcao.valor }"
                :data-opcao="opcao.valor"
                @click="alternarComparacao(opcao.valor)"
              >
                {{ opcao.rotulo }}
              </button>
            </li>
          </ul>
        </section>

        <p v-if="erro" class="aviso">{{ erro }}</p>

        <button
          type="button"
          class="principal"
          :disabled="enviando"
          data-acao="enviar"
          @click="enviar()"
        >
          {{ enviando ? 'Enviando...' : 'Enviar' }}
        </button>

        <button type="button" class="pular" :disabled="enviando" data-acao="pular" @click="pular()">
          Pular
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { checkin } from '@/servicos/checkin-do-dia';
import { enviarFeedback, registrarEvento, type Feedback } from '@/servicos/eventos';

/**
 * Feedback de depois da prática (PRA-05) e a conclusão que o alimenta (PRA-06).
 *
 * Os rótulos são os do requisito, letra por letra. Os valores que viajam para
 * a API são outros de propósito: a API já falava `leve-demais` antes de a tela
 * existir, e renomear a coluna por causa de um rótulo seria trocar o dado por
 * causa da legenda.
 */

type Intensidade = NonNullable<Feedback['intensidadePercebida']>;
type Comparacao = NonNullable<Feedback['comparacao']>;

const INTENSIDADES: { valor: Intensidade; rotulo: string }[] = [
  { valor: 'leve-demais', rotulo: 'Muito leve' },
  { valor: 'na-medida', rotulo: 'Na medida' },
  { valor: 'pesada-demais', rotulo: 'Intensa' },
];

const COMPARACOES: { valor: Comparacao; rotulo: string }[] = [
  { valor: 'melhor', rotulo: 'Melhor' },
  { valor: 'igual', rotulo: 'Igual' },
  { valor: 'pior', rotulo: 'Pior' },
];

const rota = useRoute();
const router = useRouter();

const praticaId = String(rota.params.id);

const intensidade = ref<Intensidade | undefined>();
const gostou = ref<boolean | undefined>();
const comparacao = ref<Comparacao | undefined>();
const enviando = ref(false);
const erro = ref('');

/**
 * Tocar de novo na opção escolhida a desmarca.
 *
 * Sem isto, quem toca por engano não tem como voltar a "não respondi" — e não
 * responder é uma das respostas que o PRA-05 permite.
 */
function alternarIntensidade(valor: Intensidade) {
  intensidade.value = intensidade.value === valor ? undefined : valor;
}

function alternarGostei() {
  gostou.value = gostou.value === true ? undefined : true;
}

function alternarComparacao(valor: Comparacao) {
  comparacao.value = comparacao.value === valor ? undefined : valor;
}

/**
 * Manda a conclusão e depois o feedback, nesta ordem.
 *
 * A API recusa feedback sem conclusão registrada: o feedback se prende ao
 * evento de conclusão, e inverter a ordem daria 400 em toda prática.
 */
async function mandar(dados: Feedback) {
  if (enviando.value) return;

  enviando.value = true;
  erro.value = '';
  try {
    await registrarEvento(praticaId, 'CONCLUIDA', checkin.dia);
    await enviarFeedback(praticaId, checkin.dia, dados);
    router.push('/tabs/hoje');
  } catch (problema) {
    erro.value =
      problema instanceof Error ? problema.message : 'Não foi possível enviar sua resposta agora';
  } finally {
    enviando.value = false;
  }
}

function enviar() {
  // Campos em branco não viajam: a API trata ausência como "não respondeu", e
  // mandar `undefined` explícito seria dizer a mesma coisa de forma pior.
  const dados: Feedback = {};
  if (intensidade.value !== undefined) dados.intensidadePercebida = intensidade.value;
  if (gostou.value !== undefined) dados.gostou = gostou.value;
  if (comparacao.value !== undefined) dados.comparacao = comparacao.value;

  return mandar(dados);
}

/** Pular é responder "não quero responder", e a prática continua concluída. */
function pular() {
  return mandar({});
}
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: calc(24px + var(--ion-safe-area-top, 0px)) 18px
    calc(18px + var(--ion-safe-area-bottom, 0px));
}

.titulo {
  margin: 0 0 8px;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--life-texto);
}

.chamada {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.45;
  color: var(--life-texto-medio);
}

.bloco-titulo {
  margin: 0 0 12px;
  font-family: var(--life-serif);
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.opcoes {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.opcoes.tres {
  grid-template-columns: repeat(3, 1fr);
}

.opcoes.uma {
  grid-template-columns: 1fr;
}

.opcoes li {
  min-width: 0;
  display: flex;
}

.opcao {
  flex: 1;
  min-width: 0;
  padding: 18px 6px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  color: var(--life-texto-medio);
  font-size: 0.85rem;
  line-height: 1.25;
  text-align: center;
}

.opcao.escolhida {
  background: var(--life-verde);
  border-color: var(--life-verde);
  color: #fff;
}

.principal {
  margin-top: auto;
  width: 100%;
  padding: 14px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.95rem;
  font-weight: 600;
  border: 0;
  border-radius: 999px;
}

.principal[disabled] {
  opacity: 0.45;
}

.pular {
  align-self: center;
  padding: 6px 4px;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.aviso {
  margin: 0;
  text-align: center;
  font-size: 0.8rem;
  color: var(--life-texto-medio);
}
</style>
