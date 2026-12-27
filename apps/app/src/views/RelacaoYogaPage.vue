<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="fundo" aria-hidden="true"></div>

      <div class="layout">
        <!-- Espaço da paisagem, sem conteúdo -->
        <div class="lateral" aria-hidden="true"></div>

        <section class="painel">
          <header class="topo">
            <button type="button" class="voltar" aria-label="Voltar" @click="voltar">
              <ion-icon :icon="chevronBackOutline" />
            </button>

            <ol class="passos" :aria-label="rotuloPasso">
              <li v-for="i in total" :key="i" class="ponto" :class="{ feito: i <= passo }"></li>
            </ol>

            <button type="button" class="pular" @click="pular">Pular</button>
          </header>

          <p class="passo-texto">Passo {{ passo }} de {{ total }}</p>

          <h1 class="titulo">Qual sua relação<br />com o Yoga?</h1>
          <p class="subtitulo">
            Uma resposta por área. Deixe em branco o que não quiser responder — o motor trata branco
            como quem está começando, que é a escolha mais segura.
          </p>

          <ul class="areas">
            <li v-for="area in AREAS" :key="area.id" class="area" :data-area="area.id">
              <p class="area-nome">
                <img :src="area.icone" alt="" class="icone-grande" />
                {{ area.nome }}
              </p>

              <ul class="niveis">
                <li v-for="nivel in NIVEIS" :key="nivel.id">
                  <button
                    type="button"
                    class="nivel"
                    :class="{ marcada: experiencia[area.id] === nivel.id }"
                    :data-nivel="nivel.id"
                    :aria-pressed="experiencia[area.id] === nivel.id"
                    @click="escolher(area.id, nivel.id)"
                  >
                    {{ nivel.nome }}
                  </button>
                </li>
              </ul>
            </li>
          </ul>

          <button type="button" class="continuar" data-acao="continuar" @click="continuar">
            Continuar
            <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
          </button>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { arrowForwardOutline, chevronBackOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import iconeAsanas from '@/assets/icones/praticas/asanas.png';
import iconeKriyas from '@/assets/icones/praticas/kriyas.png';
import iconeMeditacaoPratica from '@/assets/icones/praticas/meditacao.png';
import iconeNidra from '@/assets/icones/praticas/nidra.png';
import iconeOutras from '@/assets/icones/praticas/outras.png';
import iconePranayama from '@/assets/icones/praticas/pranayama.png';
import {
  AREAS as AREAS_DO_ONBOARDING,
  NIVEIS as NIVEIS_DO_ONBOARDING,
  NOME_DA_AREA,
} from '@/dados/onboarding';
import { guardarPasso } from '@/servicos/respostas';

// Passo 2 do cadastro. Só aparece na primeira vez que a pessoa entra.
const router = useRouter();
const passo = 2;
const total = 6;
const rotuloPasso = computed(() => 'Passo ' + passo + ' de ' + total);

/**
 * ONB-02 — a escala do requisito, e só ela.
 *
 * A tela tinha cinco níveis próprios ("Estou começando", "Pratico há vários
 * anos", "Sou professor(a)") e gravava o mesmo nível em todas as áreas que a
 * pessoa dizia conhecer. O motor filtra por área (MOT-04, PER-003) e só
 * entende `nunca | basico | regular | experiente`: o resto chegava lá como
 * valor desconhecido, e um teto de pranayama valia como teto de ásanas.
 */
// Os nomes curtos desta tela, para a escala caber em quatro botões lado a
// lado. Os longos ("Nunca pratiquei") estão em `NOME_DO_NIVEL` e aparecem no
// resumo e em Eu, onde há largura.
const NOME_CURTO: Record<string, string> = {
  nunca: 'Nunca',
  basico: 'Básico',
  regular: 'Regular',
  experiente: 'Experiente',
};

const NIVEIS = NIVEIS_DO_ONBOARDING.map((id) => ({ id, nome: NOME_CURTO[id] ?? id }));

const ICONES_DA_AREA: Record<string, string> = {
  asanas: iconeAsanas,
  pranayama: iconePranayama,
  meditacao: iconeMeditacaoPratica,
  nidra: iconeNidra,
  kriyas: iconeKriyas,
  filosofia: iconeOutras,
  ayurveda: iconeOutras,
};

/** As sete áreas do ONB-02, nesta ordem. */
const AREAS = AREAS_DO_ONBOARDING.map((id) => ({
  id,
  icone: ICONES_DA_AREA[id],
  nome: NOME_DA_AREA[id] ?? id,
}));

const experiencia = ref<Record<string, string>>({});

/** Tocar de novo no nível escolhido o desmarca: deixar em branco é resposta. */
function escolher(area: string, nivel: string) {
  if (experiencia.value[area] === nivel) {
    delete experiencia.value[area];
    return;
  }
  experiencia.value[area] = nivel;
}

function voltar() {
  router.back();
}

// Quem não quer responder vai direto para a biblioteca escolher a própria aula.
// Quem pula as perguntas ainda precisa criar a conta (AUTH-01).
function pular() {
  router.push('/criar-conta');
}

async function continuar() {
  // Só as áreas respondidas viajam: área em branco é "não disse", e o motor
  // já trata ausência como o teto mais baixo.
  await guardarPasso(2, { experiencia: { ...experiencia.value } });
  router.push('/onboarding/consentimento-saude');
}
</script>

<style scoped>
.tela {
  --background: #fff;
}

/* Mesmo fundo da tela de objetivos: só o lado direito muda. */
.fundo {
  position: fixed;
  inset: 0;
  background: url('@/assets/fundo-perguntas.jpg') left center / cover no-repeat;
}

.layout {
  position: relative;
  display: flex;
  min-height: 100%;
}

.lateral {
  flex: none;
  width: 40%;
  max-width: 22rem;
}

.painel {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: calc(14px + var(--ion-safe-area-top, 0px)) 18px
    calc(16px + var(--ion-safe-area-bottom, 0px)) 14px;
}

.topo {
  display: flex;
  align-items: center;
  gap: 5px;
}

.voltar {
  display: flex;
  padding: 6px;
  background: none;
  border: 0;
  color: var(--life-texto);
  font-size: 1.35rem;
  cursor: pointer;
}

.pular {
  padding: 6px;
  background: none;
  border: 0;
  color: #2f6e94;
  font-size: 0.82rem;
  cursor: pointer;
}

.passos {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ponto {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #cddbe6;
}

.ponto.feito {
  background: var(--life-texto);
}

.passo-texto {
  margin: 12px 0 0;
  font-size: 0.55rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #6b8299;
}

.titulo {
  margin: 6px 0 0;
  font-family: var(--life-serif);
  font-size: clamp(1.35rem, 5.8vw, 2.1rem);
  font-weight: 600;
  line-height: 1.15;
  color: var(--life-texto);
}

.subtitulo {
  margin: 6px 0 12px;
  font-family: var(--life-serif);
  font-size: 0.8rem;
  color: #46617d;
}

/* --- Experiência por área (ONB-02) --- */

.areas {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.area {
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 16px;
  box-shadow: 0 3px 12px rgba(20, 48, 79, 0.07);
}

.area-nome {
  margin: 0 0 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--life-serif);
  font-size: 0.82rem;
  color: var(--life-texto);
}

.icone-grande {
  width: 22px;
  height: 22px;
  object-fit: contain;
  flex: none;
}

.niveis {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.niveis li {
  min-width: 0;
  display: flex;
}

/*
 * Os quatro niveis so cabem lado a lado quando o painel e largo o bastante
 * para "Experiente", que pede ~62px mais o respiro. Duas situacoes ficam
 * abaixo disso, e nas duas a grade cede para 2x2 — a palavra inteira vale
 * mais que a linha unica:
 *
 * - aparelho estreito (320px): sobravam 57px por botao;
 * - computador: a partir de 1024px o `ion-content` e limitado a 660px de
 *   leitura (F5.7) e a arte leva 40% deles, entao o painel fica com 396px e
 *   cada botao com 64px. A conta e a mesma do celular, por outro caminho.
 */
@media (max-width: 22rem), (min-width: 1024px) {
  .niveis {
    grid-template-columns: repeat(2, 1fr);
  }
}

.nivel {
  flex: 1;
  min-width: 0;
  padding: 9px 2px;
  /*
   * O Ionic herda `overflow-wrap: break-word`, que parte a palavra em vez de
   * deixa-la transbordar. Num botao de escolha isso vira "Experi/ente", que
   * se le como outra coisa. Aqui a palavra nunca parte: se faltar espaco,
   * quem cede e a grade, logo abaixo.
   */
  overflow-wrap: normal;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid #c3d2de;
  border-radius: 10px;
  color: var(--life-texto-medio);
  font-size: 0.72rem;
  line-height: 1.2;
  cursor: pointer;
}

.nivel.marcada {
  background: var(--life-texto);
  border-color: var(--life-texto);
  color: #fff;
}

.nivel:focus-visible {
  outline: 2px solid var(--life-azul-claro);
  outline-offset: 2px;
}

.continuar {
  margin: auto 0 0;
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 13px;
  font-family: var(--life-serif);
  font-size: 0.95rem;
  font-weight: 500;
  color: #fff;
  background: var(--life-texto);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}

.continuar:active {
  background: #0f2540;
}

@media (min-width: 40rem) {
  .painel {
    padding: 40px 48px;
  }

  .pular,
  .subtitulo {
    font-size: 1rem;
  }

  .passo-texto {
    font-size: 0.68rem;
  }

  .icone-grande {
    width: 28px;
    height: 28px;
  }

  .area-nome {
    font-size: 0.95rem;
  }

  .nivel {
    font-size: 0.85rem;
  }

  .continuar {
    font-size: 1.05rem;
    padding: 16px;
  }
}

/*
 * No celular a arte nao divide a linha com o formulario.
 *
 * A moldura do cadastro reservava 38 a 41% da largura para a arte em
 * qualquer tela. Num iPhone 13 (390px) isso deixava 202px para o conteudo, e
 * como o Ionic herda `overflow-wrap: break-word`, as palavras partiam ao meio
 * em vez de so apertar: "Basic/o", "Experi/ente". Abaixo de 1024px a moldura
 * empilha — a arte vira faixa no topo, mostrando a marca e a frase, e o
 * formulario vem abaixo em largura inteira, sobre superficie propria para o
 * texto nao disputar leitura com a foto.
 *
 * Os 34vh da faixa seguem a arte, nao um palpite: a frase termina a 34,7% da
 * altura da imagem, e como a proporcao dela (0,57) e proxima a de um celular,
 * `cover` deixa esse ponto perto de 34vh em telas de 0,46 a 0,57.
 */
@media (max-width: 1023.98px) {
  .layout {
    flex-direction: column;
  }

  .lateral {
    width: auto;
    max-width: none;
    height: 34vh;
    min-height: 180px;
  }

  .painel {
    background: rgba(247, 244, 238, 0.93);
    border-radius: var(--life-raio) var(--life-raio) 0 0;
  }
}
</style>
