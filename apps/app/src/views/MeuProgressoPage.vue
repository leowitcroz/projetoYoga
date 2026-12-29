<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Meu progresso</h1>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <template v-else-if="progresso">
          <!--
            A semana vem primeiro porque é a única medida que olha para
            adiante. As outras cinco contam o que já passou, e progresso que
            só olha para trás vira placar.
          -->
          <section class="semana" data-medida="semana">
            <p class="semana-numero">
              {{ progresso.semana.feitas }} de {{ progresso.semana.meta }}
            </p>
            <p class="semana-rotulo">práticas nesta semana</p>
            <p class="semana-recado">{{ recadoDaSemana }}</p>
          </section>

          <ul class="medidas">
            <li v-for="medida in medidas" :key="medida.id" class="medida" :data-medida="medida.id">
              <ion-icon :icon="medida.icone" class="medida-icone" />
              <span class="medida-numero">{{ medida.valor }}</span>
              <span class="medida-rotulo">{{ medida.rotulo }}</span>
            </li>
          </ul>

          <p class="rodape">
            O que conta aqui é o que você concluiu. Uma semana mais vazia não apaga nenhuma das
            outras.
          </p>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage, onIonViewWillEnter } from '@ionic/vue';
import {
  bookmarkOutline,
  chevronBackOutline,
  flameOutline,
  leafOutline,
  schoolOutline,
  timeOutline,
} from 'ionicons/icons';
import type { MeuProgresso } from '@life/shared';
import { buscarProgresso, textoDoTempo } from '@/servicos/eu';

/**
 * "Meu progresso" (EU-01).
 *
 * Seção 9 manda convidar, nunca cobrar. Por isso: contagem de dias e nunca
 * porcentagem ("67% da meta" é precisão falsa sobre uma meta que a própria
 * pessoa escolheu), e nenhuma frase que diga que faltou alguma coisa — o
 * JOR-002 já decidiu que não há punição por falha.
 */

const router = useRouter();
const progresso = ref<MeuProgresso | null>(null);
const carregando = ref(true);
const erro = ref('');

const medidas = computed(() => {
  const atual = progresso.value;
  if (!atual) return [];

  return [
    {
      id: 'praticas',
      icone: leafOutline,
      valor: String(atual.praticas),
      rotulo: rotulo(atual.praticas, 'prática concluída', 'práticas concluídas'),
    },
    {
      id: 'dias-seguidos',
      icone: flameOutline,
      valor: String(atual.diasSeguidos),
      rotulo: rotulo(atual.diasSeguidos, 'dia seguido', 'dias seguidos'),
    },
    {
      id: 'tempo',
      icone: timeOutline,
      valor: textoDoTempo(atual.minutosTotais),
      rotulo: 'de prática no total',
    },
    {
      id: 'aulas',
      icone: schoolOutline,
      valor: String(atual.aulasConcluidas),
      rotulo: rotulo(atual.aulasConcluidas, 'aula estudada', 'aulas estudadas'),
    },
    {
      id: 'receitas',
      icone: bookmarkOutline,
      valor: String(atual.receitasSalvas),
      rotulo: rotulo(atual.receitasSalvas, 'receita guardada', 'receitas guardadas'),
    },
  ];
});

const recadoDaSemana = computed(() => {
  const atual = progresso.value;
  if (!atual) return '';

  if (atual.praticas === 0) return 'Sua primeira prática começa quando você quiser.';
  if (atual.semana.feitas === 0) return 'A semana está aberta. Comece pelo tempo que tiver hoje.';
  if (atual.semana.feitas >= atual.semana.meta) return 'Você cumpriu o que combinou consigo.';
  return 'Está a caminho.';
});

function rotulo(quantos: number, singular: string, plural: string): string {
  return quantos === 1 ? singular : plural;
}

async function carregar(): Promise<void> {
  carregando.value = true;
  erro.value = '';
  try {
    progresso.value = await buscarProgresso();
  } catch {
    erro.value = 'Não foi possível carregar seu progresso agora.';
  } finally {
    carregando.value = false;
  }
}

void carregar();
// Voltar de uma prática concluída tem de mudar o número desta tela.
onIonViewWillEnter(carregar);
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
  margin: 0 0 16px;
  font-family: var(--life-fonte-titulo);
  font-size: 1.6rem;
  color: var(--life-azul);
}

.recado {
  margin: 24px 0;
  color: var(--life-cinza-texto);
  font-size: 0.95rem;
}

.semana {
  padding: 18px;
  /*
   * O fundo era `--life-verde-claro` (#6b8471), que de claro só tem o nome:
   * é o verde médio da marca. Com o texto em `--life-verde-texto` por cima,
   * o cartão ficava em 1,8:1 — ilegível. O verde suave põe o mesmo texto em
   * 6,2:1, e a borda devolve ao cartão o destaque que a cor cheia dava.
   */
  border: 1px solid var(--life-verde-claro);
  border-radius: var(--life-raio);
  background: var(--life-verde-suave);
  text-align: center;
}

.semana-numero {
  margin: 0;
  font-family: var(--life-fonte-titulo);
  font-size: 2rem;
  color: var(--life-verde-texto);
}

.semana-rotulo {
  margin: 2px 0 0;
  font-size: 0.9rem;
  color: var(--life-verde-texto);
}

.semana-recado {
  margin: 10px 0 0;
  font-size: 0.85rem;
  color: var(--life-cinza-texto);
}

.medidas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.medida {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 14px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(14, 48, 80, 0.08);
}

.medida-icone {
  font-size: 1.2rem;
  color: var(--life-verde-texto);
}

.medida-numero {
  font-family: var(--life-fonte-titulo);
  font-size: 1.4rem;
  color: var(--life-azul);
}

.medida-rotulo {
  font-size: 0.8rem;
  color: var(--life-cinza-texto);
}

.rodape {
  /*
   * Era uma frase solta no fim da página, do tamanho de uma nota de rodapé
   * jurídica. É a única linha da tela que fala com quem teve uma semana
   * fraca, então ganhou a superfície de apoio que o resto do app já usa para
   * o que explica alguma coisa.
   */
  margin: 18px 0 0;
  padding: 14px 16px;
  border-radius: var(--life-raio);
  background: var(--life-apoio);
  color: var(--life-texto);
  font-size: 0.85rem;
  line-height: 1.5;
}
</style>
