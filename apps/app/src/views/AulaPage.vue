<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" aria-label="Voltar" @click="voltar">
          <ion-icon :icon="chevronBackOutline" />
          Praticar
        </button>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <template v-else-if="aula">
          <!-- A marca d'água só entra na prática recomendada: é a tela que a
               pessoa abre todo dia, e é onde a assinatura faz sentido. -->
          <header :class="{ 'com-marca-dagua': ehARecomendada }">
            <h1 class="titulo">{{ ehARecomendada ? 'Sua prática de hoje' : aula.titulo }}</h1>
            <p class="tempo">{{ aula.duracaoMin }} minutos</p>
            <p v-if="ehARecomendada" class="chamada">
              Uma sequência pensada para hoje, a partir do seu perfil e do seu check-in.
            </p>
          </header>

          <!-- PRA-03: a capa segura o play até a pessoa pedir; só então a
               mídia é carregada, para a ficha não baixar vídeo de quem só veio
               ler o que a prática inclui. -->
          <video-player
            v-if="tocando && temVideo"
            ref="player"
            class="palco"
            :provedor="aula.videoProvedor"
            :fonte="aula.videoId"
            :titulo="aula.titulo"
            :poster="aula.capaUrl"
            :retomar-em="aula.progresso?.retomarEm ?? 0"
            @tocou="aoComecar"
            @progresso="aoProgredir"
            @parou="aoParar"
          />

          <div v-else class="capa-area">
            <capa-da-pratica :url="aula.capaUrl" :modalidade="aula.modalidade" alta class="capa" />
            <button
              v-if="temVideo"
              type="button"
              class="play"
              :aria-label="`Assistir ${aula.titulo}`"
              @click="comecar"
            >
              <ion-icon :icon="playSharp" />
            </button>
          </div>

          <p v-if="!tocando && retomarEm > 0" class="retomada">
            Você parou em {{ relogio(retomarEm) }}. Ao tocar, volta de lá.
          </p>

          <!-- Identificação da aula -->
          <article class="cartao identificacao">
            <h2 class="aula-titulo">{{ aula.titulo }}</h2>
            <p v-if="aula.professor" class="professor">{{ aula.professor }}</p>
            <p class="marcas">
              <span class="marca">{{
                NOME_DA_MODALIDADE[aula.modalidade] ?? aula.modalidade
              }}</span>
              <span class="marca">Nível: {{ nomeDoNivel(aula.nivelTecnico) }}</span>
            </p>
          </article>

          <!-- PRA-07: a estrutura só aparece quando o professor a descreveu. -->
          <section v-if="estrutura.length" class="bloco">
            <h2 class="bloco-titulo">O que esta prática inclui</h2>
            <ul class="partes">
              <li v-for="parte in estrutura" :key="parte.tipo" class="parte">
                <span class="simbolo" :class="parte.tom">
                  <img :src="parte.icone" alt="" />
                </span>
                <span class="sobre">
                  <strong>{{ parte.nome }} – {{ parte.minutos }} min</strong>
                  <span class="detalhe">{{ parte.descricao }}</span>
                </span>
              </li>
            </ul>
          </section>

          <button v-if="temVideo && !tocando" type="button" class="iniciar" @click="comecar">
            {{ retomarEm > 0 ? 'Continuar prática' : 'Iniciar prática' }}
            <ion-icon :icon="arrowForwardOutline" />
          </button>

          <!-- PRA-06: concluir é a pessoa que diz, não o vídeo que termina.
               Quem para no último minuto também praticou. -->
          <button
            v-if="comecou"
            type="button"
            class="iniciar"
            data-acao="concluir"
            @click="concluir"
          >
            Concluir prática
            <ion-icon :icon="checkmarkOutline" />
          </button>
          <p v-else-if="!temVideo" class="aviso">
            Esta prática ainda não tem vídeo. O professor publica pelo painel.
          </p>

          <!-- MOT-09. Só quando a prática é a que o motor indicou: quem -->
          <!-- escolheu sozinho na aba Praticar não recebeu indicação nenhuma, -->
          <!-- e dizer que recebeu seria falso. -->
          <aside v-if="porque" class="porque">
            <ion-icon :icon="bulbOutline" class="lampada" />
            <div>
              <p class="porque-titulo">Por que esta prática?</p>
              <p class="porque-texto">{{ porque }}</p>
            </div>
          </aside>

          <section v-else-if="objetivos.length" class="bloco">
            <h2 class="bloco-titulo">O que ela trabalha</h2>
            <ul class="objetivos">
              <li v-for="objetivo in objetivos" :key="objetivo">
                {{ NOME_DO_OBJETIVO[objetivo] ?? objetivo }}
              </li>
            </ul>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  arrowForwardOutline,
  bulbOutline,
  checkmarkOutline,
  chevronBackOutline,
  playSharp,
} from 'ionicons/icons';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import CapaDaPratica from '@/components/CapaDaPratica.vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { recomendacao } from '@/servicos/pratica-de-hoje';
import { montarEstrutura, porqueDaPratica } from '@/dados/blocos-da-pratica';
import {
  buscarAula,
  nomeDoNivel,
  NOME_DA_MODALIDADE,
  NOME_DO_OBJETIVO,
  salvarProgressoDaPratica,
  type Aula,
} from '@/servicos/catalogo';
import VideoPlayer from '@/components/VideoPlayer.vue';
import { criarGuardaDeProgresso } from '@/composicoes/guarda-de-progresso';
import { checkin } from '@/servicos/checkin-do-dia';
import { registrarEvento } from '@/servicos/eventos';

const rota = useRoute();
const router = useRouter();

const aula = ref<Aula | null>(null);
const carregando = ref(true);
const erro = ref('');
const tocando = ref(false);

const player = ref<{
  posicaoAtual: () => { segundos: number; duracao: number };
  pausar: () => void;
} | null>(null);

let guarda: ReturnType<typeof criarGuardaDeProgresso> | null = null;

/** Tem mídia cadastrada, seja arquivo nosso ou YouTube. */
const temVideo = computed(() => Boolean(aula.value?.videoId && aula.value.videoProvedor));

/** Onde a prática recomeça. Zero = nunca foi assistida. */
const retomarEm = computed(() => aula.value?.progresso?.retomarEm ?? 0);

function relogio(segundos: number): string {
  const inteiro = Math.max(0, Math.floor(segundos));
  return `${Math.floor(inteiro / 60)}:${String(inteiro % 60).padStart(2, '0')}`;
}

/** A estrutura da ficha, já com o nome e o símbolo de cada bloco. */
const estrutura = computed(() => montarEstrutura(aula.value?.estrutura));

/** A prática que o motor indicou hoje, se houve uma. */
const recomendada = computed(() => {
  const principal = recomendacao.value?.principal;
  return principal ? { id: principal.conteudo.id, explicacao: principal.explicacao } : undefined;
});

const ehARecomendada = computed(() => porque.value !== undefined);
const porque = computed(() => porqueDaPratica(aula.value?.id, recomendada.value));

/** Só os objetivos que a aula realmente atende, do mais forte para o mais fraco. */
const objetivos = computed(() => {
  const lista = Object.entries(aula.value?.objetivos ?? {});
  return lista
    .filter(([, peso]) => peso > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([nome]) => nome);
});

onMounted(async () => {
  try {
    const carregada = await buscarAula(String(rota.params.id));
    aula.value = carregada;
    guarda = criarGuardaDeProgresso({
      salvar: ({ segundos, duracao }) => salvarProgressoDaPratica(carregada.id, segundos, duracao),
    });
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir a aula';
  } finally {
    carregando.value = false;
  }
});

/**
 * PRA-06 — os eventos de uso.
 *
 * `comecou` é o que separa "abriu a ficha para ler" de "praticou": sair da
 * primeira não é interromper nada, e registrar interrupção a cada visita
 * encheria o histórico do motor de prática que não houve.
 */
const comecou = ref(false);
const concluiu = ref(false);

function comecar() {
  tocando.value = true;

  if (!comecou.value) {
    comecou.value = true;
    void avisarApi('INICIADA');
  }
}

/**
 * Concluir leva ao feedback, e é a tela de feedback que grava a conclusão.
 *
 * A API prende o feedback ao evento de conclusão: gravá-lo aqui também daria
 * dois eventos de conclusão para uma prática só, e o histórico do motor
 * contaria duas.
 */
function concluir() {
  concluiu.value = true;
  player.value?.pausar();
  router.push(`/tabs/praticar/${aula.value?.id ?? rota.params.id}/feedback`);
}

/**
 * Um evento perdido não pode derrubar a navegação: a pessoa está saindo da
 * tela, e um erro de rede aqui não é problema dela.
 */
async function avisarApi(tipo: 'INICIADA' | 'INTERROMPIDA', segundos?: number): Promise<void> {
  const id = aula.value?.id;
  if (!id) return;

  try {
    await registrarEvento(id, tipo, checkin.dia, segundos);
  } catch {
    // Silêncio de propósito: nada que a pessoa possa fazer a respeito.
  }
}

function aoComecar() {
  guarda?.comecouATocar();
}

function aoProgredir(dados: { segundos: number; duracao: number }) {
  void guarda?.aoProgredir(dados);
}

async function aoParar(dados: { segundos: number; duracao: number }) {
  await guarda?.aoParar(dados);
}

/**
 * Sair da tela salva onde a prática parou.
 *
 * `onBeforeRouteLeave` e não só `onBeforeUnmount`: o Ionic mantém a página
 * montada ao empilhar outra por cima, então sair não desmontaria nada.
 *
 * Chegar ao fim aqui não marca prática concluída — esse evento alimenta o
 * motor e vem com o feedback pós-prática, no F4.13.
 */
async function salvarOndeParou() {
  const posicao = player.value?.posicaoAtual();
  if (posicao) await guarda?.aoParar(posicao);
}

onBeforeRouteLeave(async () => {
  const posicao = player.value?.posicaoAtual();
  player.value?.pausar();
  await salvarOndeParou();

  // Começou e está saindo sem concluir: interrompeu (PRA-06).
  if (comecou.value && !concluiu.value) {
    await avisarApi('INTERROMPIDA', posicao?.segundos ?? 0);
  }
});

onBeforeUnmount(() => {
  void salvarOndeParou();
});

function voltar() {
  router.back();
}
</script>

<style scoped>
/* O fundo (luz do alto + folhas) vem da regra de `ion-content.tela` no tema:
   é uma atmosfera só, igual em todas as abas. */

.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(18px + var(--ion-safe-area-top, 0px)) 18px
    calc(18px + var(--ion-safe-area-bottom, 0px));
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
}

.titulo {
  margin: 0 0 2px;
  font-family: var(--life-serif);
  font-size: 1.85rem;
  line-height: 1.15;
  color: var(--life-azul-profundo);
}

.tempo {
  margin: 0 0 6px;
  font-size: 1.05rem;
  color: var(--life-texto-medio);
}

.chamada {
  margin: 0 0 18px;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.capa-area {
  position: relative;
  margin-bottom: 16px;
}

.capa {
  margin: 0;
}

.play {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  padding: 0;
  background: rgba(255, 255, 255, 0.28);
  border: 2px solid rgba(255, 255, 255, 0.85);
  border-radius: 50%;
  color: #fff;
  font-size: 1.5rem;
  backdrop-filter: blur(2px);
}

.palco {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  margin-bottom: 16px;
  background: #000;
  border-radius: var(--life-raio);
  overflow: hidden;
}

.player iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.cartao {
  padding: 14px 16px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
}

.identificacao {
  margin-bottom: 20px;
}

.aula-titulo {
  margin: 0 0 2px;
  font-size: 1.1rem;
  color: var(--life-azul-profundo);
}

.professor {
  margin: 0 0 10px;
  font-size: 0.86rem;
  color: var(--life-texto-suave);
}

.marcas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
}

.marca {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--life-verde-suave);
  font-size: 0.78rem;
  color: var(--life-verde-texto);
}

.bloco {
  margin-bottom: 20px;
}

.bloco-titulo {
  margin: 0 0 12px;
  font-family: var(--life-serif);
  font-size: 1.15rem;
  color: var(--life-azul-profundo);
}

.partes {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.parte {
  display: flex;
  align-items: center;
  gap: 12px;
}

.simbolo {
  flex: none;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 50%;
}

/* Os desenhos da marca são traço azul-marinho; dentro do círculo colorido
   eles precisam ser brancos, e o filtro faz isso sem uma segunda cópia de
   cada arquivo. */
.simbolo img {
  width: 22px;
  height: 22px;
  object-fit: contain;
  filter: brightness(0) invert(1);
}

.simbolo.rosa {
  background: #9c5f6e;
}

.simbolo.verde {
  background: var(--life-verde);
}

.simbolo.azul {
  background: var(--life-azul-claro);
}

.simbolo.dourado {
  background: #c99a4e;
}

.sobre {
  min-width: 0;
}

.sobre strong {
  display: block;
  font-size: 0.95rem;
  color: var(--life-texto);
}

.detalhe {
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}

.iniciar {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 18px;
  padding: 15px;
  background: var(--life-verde);
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
}

.porque {
  display: flex;
  gap: 12px;
  margin-bottom: 22px;
  padding: 15px 16px;
  background: var(--life-apoio);
  border-radius: var(--life-raio);
}

.lampada {
  flex: none;
  margin-top: 2px;
  font-size: 1.2rem;
  color: var(--life-verde-texto);
}

.porque-titulo {
  margin: 0 0 4px;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.porque-texto {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.55;
  color: var(--life-texto-medio);
}

.objetivos {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.objetivos li {
  padding: 5px 12px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: 999px;
  font-size: 0.82rem;
  color: var(--life-texto-medio);
}

.aviso {
  margin: 0 0 20px;
  padding: 12px 14px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  border-radius: var(--life-raio-pequeno);
  font-size: 0.85rem;
  color: var(--life-texto-medio);
}

.recado {
  padding: 40px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
