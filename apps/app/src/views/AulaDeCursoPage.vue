<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Voltar
        </button>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <template v-else-if="aula">
          <!-- EDU-07: o player fica na tela, em 16:9, e retoma de onde parou. -->
          <video-player
            v-if="aula.tipo !== 'texto'"
            ref="player"
            class="palco"
            :provedor="aula.videoProvedor"
            :fonte="aula.videoId"
            :titulo="aula.titulo"
            :retomar-em="aula.progresso.retomarEm"
            @tocou="aoComecar"
            @progresso="aoProgredir"
            @parou="aoParar"
            @fim="aoChegarAoFim"
          />

          <p v-if="retomou" class="retomada">
            Você voltou de {{ relogio(aula.progresso.retomarEm) }}.
          </p>

          <button type="button" class="curso-link" @click="irParaCurso">
            {{ aula.curso.titulo }}
          </button>
          <h1 class="titulo">Aula {{ aula.ordem }} – {{ aula.titulo }}</h1>
          <p class="marcas">
            <span class="marca">{{ NOME_DO_TIPO[aula.tipo] ?? aula.tipo }}</span>
            <span class="marca">{{ aula.duracaoMin }} min</span>
            <span v-if="aula.curso.professor" class="marca">{{ aula.curso.professor }}</span>
          </p>

          <p v-if="aula.descricao" class="descricao">{{ aula.descricao }}</p>

          <!-- EDU-02: aula de leitura mostra o texto aqui mesmo. -->
          <article v-if="aula.tipo === 'texto' && aula.texto" class="leitura">
            <p v-for="(paragrafo, indice) in paragrafos" :key="indice">{{ paragrafo }}</p>
          </article>

          <div class="acoes">
            <button
              type="button"
              class="concluir"
              :class="{ feita: aula.concluida }"
              :disabled="salvando"
              @click="alternarConclusao"
            >
              <ion-icon
                :icon="aula.concluida ? checkmarkCircle : checkmarkCircleOutline"
                aria-hidden="true"
              />
              {{ textoDoBotao }}
            </button>

            <button
              v-if="aula.proximaAula"
              type="button"
              class="proxima"
              @click="irParaProxima"
            >
              Próxima aula
              <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
            </button>
          </div>

          <p v-if="erroAoSalvar" class="erro">{{ erroAoSalvar }}</p>

          <!-- A sequência do curso, para saber onde esta aula cai. -->
          <section v-if="curso && curso.aulas.length > 1" class="sequencia">
            <h2 class="sub">Aulas deste curso</h2>
            <ol class="lista">
              <li v-for="item in curso.aulas" :key="item.id">
                <button
                  type="button"
                  class="linha"
                  :class="{ tocando: item.id === aula.id }"
                  :aria-current="item.id === aula.id ? 'true' : undefined"
                  @click="abrirAula(item.id)"
                >
                  <span class="selo" :class="{ feita: item.concluida }" aria-hidden="true">
                    <ion-icon :icon="item.concluida ? checkmarkSharp : ellipseOutline" />
                  </span>
                  <span class="texto">
                    <strong>{{ item.ordem }}. {{ item.titulo }}</strong>
                    <small>
                      {{ NOME_DO_TIPO[item.tipo] ?? item.tipo }} · {{ item.duracaoMin }} min
                      <template v-if="item.id === aula.id"> · tocando agora</template>
                      <template v-else-if="item.concluida"> · concluída</template>
                    </small>
                  </span>
                  <span v-if="fracaoVista(item.progresso) > 0" class="trilho" aria-hidden="true">
                    <span class="feito" :style="{ width: porcento(item.progresso) }"></span>
                  </span>
                </button>
              </li>
            </ol>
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
  checkmarkCircle,
  checkmarkCircleOutline,
  checkmarkSharp,
  chevronBackOutline,
  ellipseOutline,
} from 'ionicons/icons';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import VideoPlayer from '@/components/VideoPlayer.vue';
import { criarGuardaDeProgresso } from '@/composicoes/guarda-de-progresso';
import {
  buscarAula,
  buscarCurso,
  concluirAula,
  desmarcarAula,
  fracaoVista,
  NOME_DO_TIPO,
  salvarProgressoDaAula,
  type AulaCompleta,
  type CursoCompleto,
  type ProgressoDoVideo,
} from '@/servicos/aprender';

const rota = useRoute();
const router = useRouter();

const aula = ref<AulaCompleta | null>(null);
const curso = ref<CursoCompleto | null>(null);
const carregando = ref(true);
const erro = ref('');
const erroAoSalvar = ref('');
const salvando = ref(false);
const retomou = ref(false);

const player = ref<{
  posicaoAtual: () => { segundos: number; duracao: number };
  pausar: () => void;
} | null>(null);

let guarda: ReturnType<typeof criarGuardaDeProgresso> | null = null;

const paragrafos = computed(() =>
  (aula.value?.texto ?? '')
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha !== ''),
);

const textoDoBotao = computed(() => {
  if (salvando.value) return 'Salvando...';
  return aula.value?.concluida ? 'Aula concluída' : 'Marcar como concluída';
});

function relogio(segundos: number): string {
  const inteiro = Math.max(0, Math.floor(segundos));
  return `${Math.floor(inteiro / 60)}:${String(inteiro % 60).padStart(2, '0')}`;
}

function porcento(progresso?: ProgressoDoVideo | null): string {
  return `${Math.round(fracaoVista(progresso) * 100)}%`;
}

/**
 * Carrega a aula e o curso.
 *
 * O `watch` com `immediate` em vez de `onMounted` porque o Ionic reaproveita
 * a mesma tela ao navegar de uma aula para a próxima: com `onMounted`, tocar
 * em "Próxima aula" trocaria a URL e deixaria a aula anterior na tela.
 */
watch(
  () => rota.params.id,
  async (id) => {
    if (!id || rota.name !== 'aula-de-curso') return;

    carregando.value = true;
    erro.value = '';
    erroAoSalvar.value = '';
    retomou.value = false;
    try {
      const carregada = await buscarAula(String(id));
      aula.value = carregada;
      retomou.value = carregada.progresso.retomarEm > 0;
      guarda = criarGuardaDeProgresso({
        salvar: ({ segundos, duracao }) => salvarProgressoDaAula(carregada.id, segundos, duracao),
      });
      // O curso vem depois: a aula é o que a pessoa veio ver, e esperar as
      // duas deixaria o player parado por causa da lista de baixo.
      curso.value = await buscarCurso(carregada.curso.id);
    } catch (problema) {
      erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir a aula';
    } finally {
      carregando.value = false;
    }
  },
  { immediate: true },
);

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
 * Chegou ao fim: o servidor conclui sozinho aos 90%, e aqui só refletimos
 * isso na tela. Marcar por conta própria faria a tela discordar do banco
 * quando a duração medida não bater com a do catálogo.
 */
async function aoChegarAoFim() {
  const posicao = player.value?.posicaoAtual();
  if (!aula.value || !posicao) return;
  try {
    const resposta = await salvarProgressoDaAula(
      aula.value.id,
      posicao.segundos,
      posicao.duracao,
    );
    aula.value = { ...aula.value, concluida: resposta.concluida };
    if (resposta.concluida) await recarregarCurso();
  } catch {
    // Sem rede, o botão continua ali para marcar na mão.
  }
}

async function alternarConclusao() {
  const atual = aula.value;
  if (!atual) return;

  salvando.value = true;
  erroAoSalvar.value = '';
  try {
    if (atual.concluida) await desmarcarAula(atual.id);
    else await concluirAula(atual.id);
    aula.value = { ...atual, concluida: !atual.concluida };
    await recarregarCurso();
  } catch (problema) {
    erroAoSalvar.value =
      problema instanceof Error ? problema.message : 'Não foi possível salvar agora';
  } finally {
    salvando.value = false;
  }
}

async function recarregarCurso() {
  if (!aula.value) return;
  try {
    curso.value = await buscarCurso(aula.value.curso.id);
  } catch {
    // A lista continua mostrando o estado anterior. Não vale um erro na tela.
  }
}

function irParaCurso() {
  if (aula.value) router.push(`/tabs/aprender/curso/${aula.value.curso.id}`);
}

function abrirAula(id: string) {
  if (id !== aula.value?.id) router.push(`/tabs/aprender/aula/${id}`);
}

function irParaProxima() {
  if (aula.value?.proximaAula) abrirAula(aula.value.proximaAula.id);
}

/**
 * Salva ao sair da tela.
 *
 * `onBeforeRouteLeave` e não só `onBeforeUnmount`: o Ionic mantém a página
 * montada ao empilhar outra em cima, então sair para outra tela não
 * desmontaria nada e o último trecho assistido se perderia.
 */
async function salvarOndeParou() {
  const posicao = player.value?.posicaoAtual();
  if (posicao) await guarda?.aoParar(posicao);
}

onBeforeRouteLeave(async () => {
  player.value?.pausar();
  await salvarOndeParou();
});

onBeforeUnmount(() => {
  void salvarOndeParou();
});
</script>

<style scoped>
/* O fundo (luz do alto + folhas) vem da regra de `ion-content.tela` no tema:
   é uma atmosfera só, igual em todas as abas. */

.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(18px + var(--ion-safe-area-top, 0px)) 18px 18px;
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
  cursor: pointer;
}

.palco {
  margin-bottom: 10px;
}

.retomada {
  margin: 0 0 12px;
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.curso-link {
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.8rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
}

.titulo {
  margin: 4px 0 8px;
  font-family: var(--life-serif);
  font-size: 1.45rem;
  line-height: 1.2;
  color: var(--life-azul-profundo);
}

.marcas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 14px;
}

.marca {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--life-ficha);
  font-size: 0.78rem;
  color: var(--life-azul-profundo);
}

.descricao {
  margin: 0 0 16px;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--life-texto-medio);
}

.leitura {
  margin-bottom: 18px;
  padding: 16px;
  background: var(--life-superficie);
  border-radius: var(--life-raio);
}

.leitura p {
  margin: 0 0 12px;
  font-size: 0.94rem;
  line-height: 1.7;
  color: var(--life-texto);
}

.leitura p:last-child {
  margin-bottom: 0;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.concluir {
  flex: 1 1 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px;
  background: var(--life-verde);
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.concluir.feita {
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
}

.concluir[disabled] {
  cursor: default;
  opacity: 0.75;
}

.proxima {
  flex: 1 1 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  background: none;
  border: 1px solid var(--life-verde);
  border-radius: 999px;
  color: var(--life-verde-texto);
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;
}

.erro {
  margin: 10px 0 0;
  font-size: 0.85rem;
  text-align: center;
  color: #a33;
}

.sequencia {
  margin-top: 24px;
}

.sub {
  margin: 0 0 10px;
  font-family: var(--life-serif);
  font-size: 1.05rem;
  color: var(--life-azul-profundo);
}

.lista {
  margin: 0;
  padding: 0;
  list-style: none;
}

.linha {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
  padding: 10px 12px 12px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  text-align: left;
  cursor: pointer;
  overflow: hidden;
}

.linha.tocando {
  border-color: var(--life-verde);
  background: var(--life-verde-suave);
}

.selo {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--life-ficha);
  color: var(--life-texto-suave);
  font-size: 0.8rem;
}

.selo.feita {
  background: var(--life-verde);
  color: #fff;
}

.texto {
  display: block;
  min-width: 0;
}

.texto strong {
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

.texto small {
  font-size: 0.76rem;
  color: var(--life-texto-suave);
}

/* A barrinha mora na borda de baixo do cartão: ocupa altura nenhuma e não
   empurra o texto. */
.trilho {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: var(--life-borda);
}

.feito {
  display: block;
  height: 100%;
  background: var(--life-verde);
}

.recado {
  padding: 40px 0;
  text-align: center;
  color: var(--life-texto-suave);
}
</style>
