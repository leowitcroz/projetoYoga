<template>
  <div class="motor">
    <!--
      Os controles aqui são os do YouTube, não os nossos.

      Sobrepor a nossa barra ao player deles — para ter velocidade e ±10s
      iguais aos do vídeo próprio — vai contra os Termos de Serviço do YouTube,
      que exigem que o player fique visível e sem nada por cima. O que fazemos
      pela IFrame API é só o que ela foi feita para permitir: retomar de onde
      parou e perguntar o tempo atual para salvar o progresso.

      Quando o conteúdo migrar para o provedor definitivo (P-03), toda aula cai
      no motor direto e os controles ficam iguais em todo lugar.
    -->
    <div ref="caixa" class="quadro"></div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps<{
  /** O identificador de 11 caracteres do vídeo no YouTube. */
  idDoVideo: string;
  titulo: string;
  retomarEm?: number;
}>();

const emitir = defineEmits<{
  progresso: [{ segundos: number; duracao: number }];
  tocou: [];
  parou: [{ segundos: number; duracao: number }];
  fim: [];
  falhou: [];
}>();

/** Só o pedaço da API do YouTube que usamos. */
interface PlayerDoYoutube {
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

interface ApiDoYoutube {
  Player: new (
    elemento: HTMLElement,
    opcoes: Record<string, unknown>,
  ) => PlayerDoYoutube;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
}

declare global {
  interface Window {
    YT?: ApiDoYoutube;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const caixa = ref<HTMLDivElement | null>(null);
let player: PlayerDoYoutube | null = null;
let pulso: ReturnType<typeof setInterval> | undefined;
const posicao = ref(0);
const duracao = ref(0);

const ENDERECO_DA_API = 'https://www.youtube.com/iframe_api';

/**
 * Carrega a biblioteca do YouTube uma vez só.
 *
 * Ela instala um gancho global (`onYouTubeIframeAPIReady`) que dispara uma
 * única vez na vida da página. Abrir a segunda aula chamaria um gancho que já
 * tocou e ficaria esperando para sempre — por isso quem chega depois olha se
 * `window.YT` já existe.
 */
function carregarApi(): Promise<ApiDoYoutube> {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  return new Promise((resolver, recusar) => {
    const anterior = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      anterior?.();
      if (window.YT) resolver(window.YT);
      else recusar(new Error('A biblioteca do YouTube carregou sem o player'));
    };

    if (!document.querySelector(`script[src="${ENDERECO_DA_API}"]`)) {
      const script = document.createElement('script');
      script.src = ENDERECO_DA_API;
      script.async = true;
      script.onerror = () => recusar(new Error('Não foi possível carregar o player do YouTube'));
      document.head.append(script);
    }
  });
}

/**
 * O tempo é perguntado de segundo em segundo.
 *
 * A IFrame API não avisa o tempo passando: ela só avisa mudanças de estado.
 * Sem este pulso, o progresso de um vídeo do YouTube só seria conhecido ao
 * pausar — e quem assiste direto até o fim não teria progresso nenhum.
 */
function comecarAPerguntar() {
  if (pulso) clearInterval(pulso);
  pulso = setInterval(() => {
    if (!player) return;
    posicao.value = player.getCurrentTime();
    duracao.value = player.getDuration();
    emitir('progresso', { segundos: posicao.value, duracao: duracao.value });
  }, 1000);
}

function pararDePerguntar() {
  if (pulso) clearInterval(pulso);
  pulso = undefined;
}

onMounted(async () => {
  let api: ApiDoYoutube;
  try {
    api = await carregarApi();
  } catch {
    emitir('falhou');
    return;
  }
  if (!caixa.value) return;

  player = new api.Player(caixa.value, {
    videoId: props.idDoVideo,
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      start: Math.floor(props.retomarEm ?? 0),
    },
    events: {
      onStateChange: (evento: { data: number }) => {
        if (evento.data === api.PlayerState.PLAYING) {
          emitir('tocou');
          comecarAPerguntar();
          return;
        }

        pararDePerguntar();
        if (player) {
          posicao.value = player.getCurrentTime();
          duracao.value = player.getDuration();
        }
        emitir('parou', { segundos: posicao.value, duracao: duracao.value });
        if (evento.data === api.PlayerState.ENDED) emitir('fim');
      },
      onError: () => emitir('falhou'),
    },
  });
});

onBeforeUnmount(() => {
  pararDePerguntar();
  player?.destroy();
  player = null;
});

defineExpose({
  posicaoAtual: () => ({ segundos: posicao.value, duracao: duracao.value }),
  pausar: () => pararDePerguntar(),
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

.quadro,
.quadro :deep(iframe) {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}
</style>
