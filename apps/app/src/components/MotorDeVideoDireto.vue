<template>
  <div ref="caixa" class="motor">
    <video
      ref="midia"
      class="midia"
      :src="url"
      :poster="poster ?? undefined"
      playsinline
      preload="metadata"
      @loadedmetadata="aoCarregarMetadados"
      @timeupdate="aoAndar"
      @play="aoTocar"
      @pause="aoPausar"
      @ended="aoTerminar"
      @waiting="esperando = true"
      @playing="esperando = false"
      @error="aoFalhar"
      @click="alternar"
    ></video>

    <div v-if="esperando" class="esperando" role="status">
      <span class="roda" aria-hidden="true"></span>
      <span class="so-leitor">Carregando o vídeo</span>
    </div>

    <!-- Um toque grande no meio enquanto está parado: num celular, acertar o
         botão de 36px da barra com o polegar é pedir demais. -->
    <button
      v-if="!tocando && !esperando"
      type="button"
      class="toque-grande"
      :aria-label="`Tocar ${titulo}`"
      @click="alternar"
    >
      <ion-icon :icon="playSharp" aria-hidden="true" />
    </button>

    <div class="controles" :class="{ escondidos: tocando && !mexendo }">
      <input
        class="linha"
        type="range"
        min="0"
        :max="Math.max(duracao, 1)"
        step="0.5"
        :value="posicao"
        :aria-label="'Posição no vídeo de ' + titulo"
        :aria-valuetext="`${relogio(posicao)} de ${relogio(duracao)}`"
        @input="buscar"
      />

      <div class="botoes">
        <button type="button" :aria-label="tocando ? 'Pausar' : 'Tocar'" @click="alternar">
          <ion-icon :icon="tocando ? pauseSharp : playSharp" aria-hidden="true" />
        </button>

        <button type="button" aria-label="Voltar 10 segundos" @click="pular(-10)">
          <ion-icon :icon="playBackSharp" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Avançar 10 segundos" @click="pular(10)">
          <ion-icon :icon="playForwardSharp" aria-hidden="true" />
        </button>

        <span class="tempo">{{ relogio(posicao) }} / {{ relogio(duracao) }}</span>

        <button
          type="button"
          class="velocidade"
          :aria-label="`Velocidade: ${velocidade}x. Tocar para mudar`"
          @click="proximaVelocidade"
        >
          {{ velocidade }}x
        </button>

        <button
          type="button"
          :aria-label="mudo ? 'Tirar do mudo' : 'Deixar mudo'"
          @click="alternarMudo"
        >
          <ion-icon :icon="mudo ? volumeMuteSharp : volumeHighSharp" aria-hidden="true" />
        </button>
        <input
          class="volume"
          type="range"
          min="0"
          max="1"
          step="0.05"
          :value="mudo ? 0 : volume"
          aria-label="Volume"
          @input="mudarVolume"
        />

        <button type="button" aria-label="Tela cheia" @click="telaCheia">
          <ion-icon :icon="expandSharp" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import {
  expandSharp,
  pauseSharp,
  playBackSharp,
  playForwardSharp,
  playSharp,
  volumeHighSharp,
  volumeMuteSharp,
} from 'ionicons/icons';
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps<{
  /** URL do arquivo. Em `direto` o identificador da mídia é a própria URL. */
  url: string;
  titulo: string;
  poster?: string | null;
  /** Segundo em que o vídeo deve começar, vindo do progresso salvo. */
  retomarEm?: number;
}>();

const emitir = defineEmits<{
  progresso: [{ segundos: number; duracao: number }];
  tocou: [];
  parou: [{ segundos: number; duracao: number }];
  fim: [];
  falhou: [];
}>();

const caixa = ref<HTMLDivElement | null>(null);
const midia = ref<HTMLVideoElement | null>(null);

const tocando = ref(false);
const esperando = ref(false);
const posicao = ref(0);
const duracao = ref(0);
const velocidade = ref(1);
const volume = ref(1);
const mudo = ref(false);
/** Enquanto a pessoa mexe, a barra não some. */
const mexendo = ref(true);
let sumir: ReturnType<typeof setTimeout> | undefined;

const VELOCIDADES = [1, 1.25, 1.5, 2] as const;

function relogio(segundos: number): string {
  if (!Number.isFinite(segundos) || segundos < 0) return '0:00';
  const inteiro = Math.floor(segundos);
  const minutos = Math.floor(inteiro / 60);
  const resto = inteiro % 60;
  return `${minutos}:${String(resto).padStart(2, '0')}`;
}

/**
 * A retomada acontece quando os metadados chegam, não ao montar.
 *
 * Antes disso o navegador não sabe a duração e recusa qualquer busca: pedir
 * para pular para o segundo 300 cedo demais simplesmente não tem efeito, e a
 * aula recomeçaria do zero sem avisar ninguém.
 */
function aoCarregarMetadados() {
  const video = midia.value;
  if (!video) return;

  duracao.value = Number.isFinite(video.duration) ? video.duration : 0;

  const inicio = props.retomarEm ?? 0;
  if (inicio > 0 && inicio < duracao.value) {
    video.currentTime = inicio;
    posicao.value = inicio;
  }
}

function aoAndar() {
  const video = midia.value;
  if (!video) return;
  posicao.value = video.currentTime;
  emitir('progresso', { segundos: video.currentTime, duracao: duracao.value });
}

function aoTocar() {
  tocando.value = true;
  emitir('tocou');
  esconderDepois();
}

function aoPausar() {
  tocando.value = false;
  mostrarControles();
  emitir('parou', { segundos: posicao.value, duracao: duracao.value });
}

function aoTerminar() {
  tocando.value = false;
  mostrarControles();
  emitir('parou', { segundos: duracao.value, duracao: duracao.value });
  emitir('fim');
}

function aoFalhar() {
  esperando.value = false;
  emitir('falhou');
}

function alternar() {
  const video = midia.value;
  if (!video) return;
  mostrarControles();
  if (video.paused) void video.play().catch(() => emitir('falhou'));
  else video.pause();
}

function pular(segundos: number) {
  const video = midia.value;
  if (!video) return;
  const alvo = video.currentTime + segundos;
  const teto = duracao.value > 0 ? duracao.value : alvo;
  video.currentTime = Math.min(Math.max(alvo, 0), teto);
  posicao.value = video.currentTime;
  mostrarControles();
}

function buscar(evento: Event) {
  const video = midia.value;
  if (!video) return;
  const valor = Number((evento.target as HTMLInputElement).value);
  video.currentTime = valor;
  posicao.value = valor;
  mostrarControles();
}

function proximaVelocidade() {
  const indice = VELOCIDADES.indexOf(velocidade.value as (typeof VELOCIDADES)[number]);
  velocidade.value = VELOCIDADES[(indice + 1) % VELOCIDADES.length] ?? 1;
  if (midia.value) midia.value.playbackRate = velocidade.value;
  mostrarControles();
}

function mudarVolume(evento: Event) {
  const valor = Number((evento.target as HTMLInputElement).value);
  volume.value = valor;
  mudo.value = valor === 0;
  if (midia.value) {
    midia.value.volume = valor;
    midia.value.muted = mudo.value;
  }
  mostrarControles();
}

function alternarMudo() {
  mudo.value = !mudo.value;
  if (midia.value) midia.value.muted = mudo.value;
  mostrarControles();
}

/**
 * Tela cheia na caixa, não no `<video>`.
 *
 * No elemento de vídeo, o navegador troca os nossos controles pelos dele e
 * some com a velocidade e o avançar de 10s. O iPhone é a exceção: lá o
 * `<video>` só abre em tela cheia pelo caminho nativo da Apple.
 */
async function telaCheia() {
  const alvo = caixa.value;
  const video = midia.value as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
  if (!alvo) return;

  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (alvo.requestFullscreen) await alvo.requestFullscreen();
    else video?.webkitEnterFullscreen?.();
  } catch {
    // Alguns navegadores recusam sem gesto direto. Não é motivo para avisar
    // nada: a pessoa continua assistindo do mesmo jeito.
  }
}

function mostrarControles() {
  mexendo.value = true;
  esconderDepois();
}

function esconderDepois() {
  if (sumir) clearTimeout(sumir);
  sumir = setTimeout(() => {
    if (tocando.value) mexendo.value = false;
  }, 2600);
}

onMounted(() => {
  if (midia.value) midia.value.volume = volume.value;
});

onBeforeUnmount(() => {
  if (sumir) clearTimeout(sumir);
  // Soltar a mídia explicitamente: sem isto, sair da tela durante o download
  // deixa a conexão aberta até o navegador decidir recolhê-la.
  midia.value?.pause();
});

/** A tela precisa saber onde paramos para salvar ao sair. */
defineExpose({
  posicaoAtual: () => ({ segundos: posicao.value, duracao: duracao.value }),
  pausar: () => midia.value?.pause(),
});
</script>

<style scoped>
.motor {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #0b1b2b;
  border-radius: var(--life-raio);
  overflow: hidden;
}

/* Em tela cheia o arredondamento vira uma moldura preta nos cantos. */
.motor:fullscreen {
  border-radius: 0;
  aspect-ratio: auto;
  height: 100%;
}

.midia {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  background: #0b1b2b;
}

.esperando {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}

.roda {
  width: 34px;
  height: 34px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: girar 0.8s linear infinite;
}

@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .roda {
    animation-duration: 2.4s;
  }
}

.toque-grande {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: none;
  border: 0;
  color: #fff;
  font-size: 3.4rem;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.5);
  cursor: pointer;
}

.controles {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 6px 10px 8px;
  background: linear-gradient(to top, rgba(6, 20, 32, 0.92), rgba(6, 20, 32, 0));
  transition: opacity 0.25s ease;
}

/* Some enquanto toca, para o vídeo ficar inteiro na tela; volta a qualquer
   toque. Continua no DOM: escondê-lo com `v-if` tiraria o foco do teclado de
   quem está navegando pelos botões. */
.controles.escondidos {
  opacity: 0;
}

.controles:focus-within {
  opacity: 1;
}

.linha {
  width: 100%;
  margin: 0 0 2px;
  accent-color: var(--life-verde);
  cursor: pointer;
}

.botoes {
  display: flex;
  align-items: center;
  gap: 2px;
  color: #fff;
}

.botoes button {
  display: grid;
  place-items: center;
  min-width: 34px;
  height: 34px;
  padding: 0 4px;
  background: none;
  border: 0;
  border-radius: 8px;
  color: #fff;
  font-size: 1.15rem;
  cursor: pointer;
}

.botoes button:active {
  background: rgba(255, 255, 255, 0.18);
}

.velocidade {
  font-size: 0.72rem !important;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.tempo {
  flex: 1;
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  opacity: 0.9;
}

.volume {
  width: 54px;
  accent-color: #fff;
}

/* Num celular estreito o volume não cabe junto do resto; o botão de mudo
   continua lá e dá conta do essencial. */
@media (max-width: 380px) {
  .volume {
    display: none;
  }
}

.so-leitor {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
