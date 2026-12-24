<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <header class="topo com-marca-dagua">
          <div class="saudacao">
            <h1 class="titulo">{{ saudacao }}, {{ primeiroNome }}</h1>
            <p class="acolhimento">“{{ acolhimento }}”</p>
          </div>

          <button
            type="button"
            class="avatar"
            :aria-label="'Perfil de ' + primeiroNome"
            @click="irParaPerfil"
          >
            <img v-if="foto" :src="foto" alt="" class="foto" />
            <ion-icon v-else :icon="personOutline" />
          </button>
        </header>

        <section class="bloco">
          <h2 class="bloco-titulo">Como você está hoje?</h2>

          <!-- Onde dói: só aparece para quem respondeu que sente dor (CHK-03). -->
          <div v-if="faltaLocalDaDor" class="carrossel">
            <p class="pergunta">
              <ion-icon :icon="iconeDaDor" class="pergunta-icone" />
              Onde está doendo?
            </p>

            <ul class="regioes">
              <li v-for="regiao in regioesDaDor" :key="regiao.valor">
                <button
                  type="button"
                  class="opcao regiao"
                  :class="{ escolhida: regiaoEscolhida === regiao.valor }"
                  @click="regiaoEscolhida = regiao.valor"
                >
                  {{ regiao.rotulo }}
                </button>
              </li>
            </ul>

            <p class="cuidado">
              Com dor, a prática vem mais suave. Dor forte ou persistente pede avaliação de um
              profissional de saúde.
            </p>

            <button
              type="button"
              class="continuar"
              :disabled="!regiaoEscolhida"
              @click="confirmarLocalDaDor"
            >
              Continuar
            </button>
          </div>

          <!-- Duas perguntas por vez, até responder as sete. -->
          <div v-else-if="perguntasDaVez.length" class="carrossel">
            <div v-for="pergunta in perguntasDaVez" :key="pergunta.id" class="dupla">
              <p class="pergunta">
                <ion-icon :icon="pergunta.icone" class="pergunta-icone" />
                {{ pergunta.pergunta }}
              </p>

              <ul class="opcoes">
                <li v-for="opcao in pergunta.opcoes" :key="opcao.valor">
                  <button
                    type="button"
                    class="opcao"
                    :class="{ escolhida: escolhas[pergunta.id] === opcao.valor }"
                    @click="escolhas[pergunta.id] = opcao.valor"
                  >
                    {{ opcao.rotulo }}
                  </button>
                </li>
              </ul>
            </div>

            <button type="button" class="continuar" :disabled="!podeContinuar" @click="continuar">
              Continuar
            </button>
          </div>

          <!-- Respondeu tudo: vira o resumo, que continua editável (CHK-04). -->
          <ul v-else class="resumo">
            <li
              v-for="pergunta in perguntas"
              :key="pergunta.id"
              :class="{ largo: pergunta.id === 'dor' }"
            >
              <button
                type="button"
                class="cartao"
                :class="{ atencao: pergunta.id === 'dor' && temDor() }"
                @click="refazer(pergunta.id)"
              >
                <ion-icon :icon="pergunta.icone" class="cartao-icone" />
                <span class="cartao-nome">{{ pergunta.nome }}</span>
                <span class="cartao-valor">{{ valorNoResumo(pergunta.id) }}</span>
              </button>
            </li>
          </ul>
        </section>

        <section v-if="checkinCompleto" class="bloco">
          <h2 class="bloco-titulo">Quanto tempo você tem hoje?</h2>

          <ul class="tempos">
            <li v-for="minutos in temposDisponiveis" :key="minutos">
              <button
                type="button"
                class="tempo"
                :class="{ escolhido: checkin.tempo === minutos }"
                @click="escolherTempo(minutos)"
              >
                {{ rotuloDoTempo(minutos) }}
              </button>
            </li>
          </ul>

          <button
            type="button"
            class="principal"
            :disabled="checkin.tempo === undefined || buscando"
            @click="atualizarPratica"
          >
            {{ buscando ? 'Montando sua prática...' : 'Recomendar minha prática' }}
          </button>

          <p v-if="erroDaRecomendacao" class="aviso">{{ erroDaRecomendacao }}</p>
        </section>

        <!-- MOT-18: o motor quer saber mais uma coisa. Fica acima da prática
             porque a resposta troca a prática — ler primeiro o que vai mudar
             é ler informação que o app já sabe ser provisória. -->
        <section v-if="recomendacao?.perguntaPendente" class="bloco" data-secao="pergunta">
          <h2 class="bloco-titulo">Mais uma coisa</h2>

          <p class="pergunta-adaptativa">{{ recomendacao.perguntaPendente.pergunta }}</p>
          <p class="pergunta-porque">{{ recomendacao.perguntaPendente.explicacao }}</p>

          <ul class="opcoes duas">
            <li v-for="opcao in recomendacao.perguntaPendente.opcoes" :key="String(opcao.valor)">
              <button
                type="button"
                class="opcao"
                :disabled="respondendoContexto"
                @click="responderPergunta(opcao.valor)"
              >
                {{ opcao.rotulo }}
              </button>
            </li>
          </ul>

          <p v-if="erroDaRecomendacao" class="aviso">{{ erroDaRecomendacao }}</p>
        </section>

        <!-- HOME-02 e HOME-03: a prática de hoje, com o porquê. -->
        <section v-if="recomendacao?.principal" class="bloco" data-secao="pratica">
          <h2 class="bloco-titulo">Sua prática de hoje</h2>

          <!-- HOME-05 / CTX-004: a Home muda depois que a pessoa pratica. -->
          <p v-if="recomendacao.jaPraticouHoje" class="concluida">
            Você já praticou hoje. Se quiser repetir ou fazer mais, fique à vontade.
          </p>

          <p v-if="recomendacao.aviso" class="aviso-seguranca">{{ recomendacao.aviso }}</p>

          <article class="pratica">
            <capa-da-pratica
              :url="recomendacao.principal.conteudo.capaUrl"
              :modalidade="recomendacao.principal.conteudo.modalidade"
              :duracao-min="recomendacao.principal.conteudo.duracaoMin"
              alta
              class="capa"
            />

            <p class="pratica-tipo">{{ recomendacao.principal.conteudo.modalidade }}</p>
            <h3 class="pratica-titulo">{{ recomendacao.principal.conteudo.titulo }}</h3>
            <p v-if="recomendacao.principal.conteudo.professor" class="pratica-professor">
              com {{ recomendacao.principal.conteudo.professor }}
            </p>
            <p class="pratica-porque">{{ recomendacao.principal.explicacao }}</p>
            <button type="button" class="principal" @click="iniciarPratica">Iniciar prática</button>
          </article>

          <article v-if="recomendacao.alternativa" class="pratica alternativa">
            <p class="pratica-tipo">
              Se preferir · {{ recomendacao.alternativa.conteudo.modalidade }}
            </p>
            <h3 class="pratica-titulo">{{ recomendacao.alternativa.conteudo.titulo }}</h3>
            <p class="pratica-tempo">{{ recomendacao.alternativa.conteudo.duracaoMin }} min</p>
          </article>
        </section>

        <!-- EU-03: de tempos em tempos, confere se o objetivo ainda é aquele.
             Fica acima dos cards, e abaixo da prática: é pergunta de rumo, não
             do dia — não pode passar à frente do que a pessoa veio fazer. -->
        <section v-if="revisao" class="bloco" data-secao="revisao-objetivo">
          <h2 class="bloco-titulo">Seu objetivo</h2>

          <p class="pergunta-adaptativa">
            Seu objetivo principal continua sendo
            {{ NOME_DO_OBJETIVO[revisao.objetivo] ?? revisao.objetivo }}?
          </p>
          <p class="pergunta-porque">
            O que você busca muda com o tempo, e a prática que a gente sugere acompanha.
          </p>

          <ul class="opcoes duas">
            <li>
              <button
                type="button"
                class="opcao"
                data-acao="manter"
                :disabled="respondendoRevisao"
                @click="responderRevisao(true)"
              >
                Sim, continua
              </button>
            </li>
            <li>
              <button
                type="button"
                class="opcao"
                data-acao="ajustar"
                :disabled="respondendoRevisao"
                @click="responderRevisao(false)"
              >
                Quero ajustar
              </button>
            </li>
          </ul>
        </section>

        <!-- HOME-04: os três cards secundários, menores que a prática. Cada um
             só aparece se a sua etapa respondeu: etapa sem acervo não vira
             card vazio nem buraco na tela. -->
        <section v-if="cards.length" class="bloco">
          <h2 class="bloco-titulo">Para hoje também</h2>

          <ul class="cards">
            <li v-for="card in cards" :key="card.id">
              <button
                type="button"
                class="card"
                :data-card="card.id"
                @click="router.push(card.destino)"
              >
                <ion-icon :icon="card.icone" class="card-icone" />
                <span class="card-nome">{{ card.nome }}</span>
                <span class="card-detalhe">{{ card.detalhe }}</span>
              </button>
            </li>
          </ul>
        </section>

        <!-- HOME-06: explore algo novo. Convite, nunca prescrição (SEG-R02). -->
        <section v-if="recomendacao?.descoberta" class="bloco" data-secao="descoberta">
          <h2 class="bloco-titulo">Explore algo novo</h2>

          <article class="pratica descoberta">
            <p class="pratica-tipo">{{ recomendacao.descoberta.conteudo.modalidade }}</p>
            <h3 class="pratica-titulo">{{ recomendacao.descoberta.conteudo.titulo }}</h3>
            <p class="pratica-tempo">{{ recomendacao.descoberta.conteudo.duracaoMin }} min</p>
            <p class="pratica-porque">{{ recomendacao.descoberta.explicacao }}</p>
            <p class="convite">
              Se tiver vontade, experimente. Não faz parte da prática de hoje — é só uma porta
              aberta.
            </p>
            <button type="button" class="secundario" @click="abrirDescoberta">
              Ver esta prática
            </button>
          </article>
        </section>

        <!-- CHK-07: quem não quer recomendação escolhe a própria aula. -->
        <button type="button" class="escolher" @click="escolherSozinho">
          Prefiro escolher minha prática
        </button>

        <figure class="ditado">
          <blockquote>“{{ ditado.texto }}”</blockquote>
          <figcaption>{{ ditado.fonte }}</figcaption>
        </figure>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage, onIonViewWillEnter } from '@ionic/vue';
import { leafOutline, personOutline, restaurantOutline, schoolOutline } from 'ionicons/icons';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import CapaDaPratica from '@/components/CapaDaPratica.vue';
import {
  perguntas,
  regioesDaDor,
  rotuloDaRegiao,
  rotuloDaResposta,
  rotuloDoTempo,
  temposDisponiveis,
  type ChaveCheckin,
} from '@/dados/checkin';
import { acolhimentoDoDia, ditadoDoDia, saudacaoDaHora } from '@/dados/frases';
import { NOME_DO_OBJETIVO } from '@/dados/onboarding';
import {
  carregarCheckin,
  checkin,
  escolherTempo,
  informarLocalDaDor,
  marcarEnviado,
  responder,
  temDor,
} from '@/servicos/checkin-do-dia';
import {
  buscando,
  erroDaRecomendacao,
  esquecerRecomendacao,
  pedirRecomendacao,
  recarregarRecomendacao,
  recomendacao,
  responderContexto,
} from '@/servicos/pratica-de-hoje';
import { buscarProgresso, registrarRevisaoDeObjetivo } from '@/servicos/eu';
import { sessao } from '@/servicos/sessao';

const router = useRouter();

// Saudação e frases são fixadas ao abrir a tela: não mudam enquanto a pessoa usa.
const agora = new Date();
const saudacao = saudacaoDaHora(agora);
const acolhimento = acolhimentoDoDia(agora);
const ditado = ditadoDoDia(agora);

const primeiroNome = computed(() => sessao.value?.usuario.nome.split(' ')[0] ?? '');
// Ainda não guardamos foto de perfil; o espaço já fica pronto para ela.
const foto = ref<string | null>(null);

/**
 * EU-03 — a pergunta de revisão do objetivo, quando a API diz que é hora.
 *
 * Lida uma vez por abertura do app, e não a cada volta à aba: a janela do
 * requisito é de 30 dias, e repetir o pedido a cada troca de aba seria rede
 * gasta para ouvir a mesma coisa.
 */
const revisao = ref<{ objetivo: string } | null>(null);
const respondendoRevisao = ref(false);

/** Respostas da tela atual, antes de a pessoa confirmar no Continuar. */
const escolhas = reactive<Partial<Record<ChaveCheckin, string>>>({});
const regiaoEscolhida = ref<string | null>(null);

/** Teto de perguntas por tela. */
const MAXIMO_POR_TELA = 3;

/**
 * As próximas perguntas sem resposta. Lista vazia = respondeu todas.
 *
 * Em vez de sempre tirar três, dividimos o que falta em telas do mesmo
 * tamanho: com sete pendentes saem 3, 2 e 2, e nenhuma tela fica com uma
 * pergunta só, boiando no meio do vazio.
 */
const perguntasDaVez = computed(() => {
  const pendentes = perguntas.filter((pergunta) => checkin.respostas[pergunta.id] === undefined);
  if (pendentes.length === 0) return [];

  const telasQueFaltam = Math.ceil(pendentes.length / MAXIMO_POR_TELA);
  return pendentes.slice(0, Math.ceil(pendentes.length / telasQueFaltam));
});

const podeContinuar = computed(() =>
  perguntasDaVez.value.every((pergunta) => escolhas[pergunta.id] !== undefined),
);

/** Disse que dói, mas ainda não disse onde. */
const faltaLocalDaDor = computed(() => temDor() && checkin.localDaDor === undefined);

/** Respondeu tudo, inclusive a região da dor quando havia dor. */
const checkinCompleto = computed(() => perguntasDaVez.value.length === 0 && !faltaLocalDaDor.value);

const iconeDaDor = perguntas.find((pergunta) => pergunta.id === 'dor')?.icone ?? '';

/** No resumo, a dor aparece junto com a região: "Leve · Lombar". */
function valorNoResumo(id: ChaveCheckin): string | undefined {
  const valor = rotuloDaResposta(id, checkin.respostas[id]);
  if (id !== 'dor' || !temDor()) return valor;

  const regiao = rotuloDaRegiao(checkin.localDaDor);
  return regiao ? `${valor} · ${regiao}` : valor;
}

/**
 * HOME-04 — os três cards secundários, na ordem das etapas 7, 8 e 9.
 *
 * As etapas só devolvem o id do item: quem mostra título e capa é a aba de
 * destino, que já carrega a ficha inteira. O card leva o *porquê*, que é o
 * que a Home tem para dizer.
 */
const cards = computed(() => {
  const dia = recomendacao.value;
  if (!dia) return [];

  const lista: { id: string; nome: string; detalhe: string; icone: string; destino: string }[] = [];

  if (dia.aprendaHoje) {
    lista.push({
      id: 'aprenda',
      nome: 'Aprenda hoje',
      detalhe: dia.aprendaHoje.motivo,
      icone: schoolOutline,
      destino: `/tabs/aprender/aula/${dia.aprendaHoje.aulaId}`,
    });
  }

  if (dia.ayurvedaHoje) {
    lista.push({
      id: 'ayurveda',
      // A seção 9 manda identificar Ayurveda como leitura tradicional sempre,
      // e não só na tela de destino: o que a pessoa lê aqui já é a leitura.
      nome: 'Ayurveda hoje · leitura tradicional',
      // AYU-001 proíbe precisão matemática falsa: é contagem de sinais, não
      // porcentagem de certeza.
      detalhe: textoDaConfianca(dia.ayurvedaHoje.confianca),
      icone: leafOutline,
      destino: `/tabs/ayurveda/orientacao/${dia.ayurvedaHoje.orientacaoId}`,
    });
  }

  // A etapa 9 sempre responde, com lista vazia inclusive: a API nunca omite
  // `cozinhaHoje`. Card sem receita e sem nada escondido não tem o que dizer,
  // e levaria a uma aba vazia — some, em vez de virar buraco.
  const cozinha = dia.cozinhaHoje;
  if (cozinha && (cozinha.receitaIds.length > 0 || cozinha.excluidasPorAlergia > 0)) {
    lista.push({
      id: 'cozinha',
      nome: 'Cozinha hoje',
      detalhe: textoDasReceitas(cozinha.receitaIds.length, cozinha.excluidasPorAlergia),
      icone: restaurantOutline,
      destino: '/tabs/cozinha',
    });
  }

  return lista;
});

function textoDaConfianca(sinais: number): string {
  if (sinais <= 0) return 'Uma leitura para observar';
  return sinais === 1
    ? 'Um sinal do seu dia aponta para isto'
    : `${sinais} sinais do seu dia apontam para isto`;
}

/**
 * COZ-01 — esconder receita com alérgeno é obrigatório, esconder calado não.
 *
 * Quando a lista fica vazia só por causa da alergia, a pessoa precisa saber
 * que havia receitas: senão a Cozinha parece simplesmente não ter nada.
 */
function textoDasReceitas(quantas: number, escondidas: number): string {
  if (quantas === 0) {
    return escondidas === 1
      ? 'Uma receita de hoje tem um alérgeno seu'
      : `${escondidas} receitas de hoje têm algum alérgeno seu`;
  }
  return quantas === 1 ? 'Uma receita para o seu dia' : `${quantas} receitas para o seu dia`;
}

/** MOT-18 — a resposta volta com a recomendação já refeita pela API. */
const respondendoContexto = ref(false);

async function responderPergunta(refeicaoRecente: boolean) {
  if (respondendoContexto.value) return;

  respondendoContexto.value = true;
  erroDaRecomendacao.value = '';
  try {
    await responderContexto(checkin.dia, refeicaoRecente);
  } catch (erro) {
    erroDaRecomendacao.value =
      erro instanceof Error ? erro.message : 'Não foi possível refazer sua prática agora';
  } finally {
    respondendoContexto.value = false;
  }
}

function abrirDescoberta() {
  const id = recomendacao.value?.descoberta?.conteudo.id;
  if (id) router.push(`/tabs/praticar/${id}`);
}

/**
 * CHK-02 — virou o dia: a recomendação que ficou na tela foi montada com as
 * respostas de ontem, e apresentá-la como a de hoje seria mentira.
 *
 * Devolve `true` quando o dia virou, para quem chamou saber que não há
 * recomendação de hoje a reler.
 */
async function conferirODia(): Promise<boolean> {
  const virou = await carregarCheckin();
  if (virou) esquecerRecomendacao();
  return virou;
}

/**
 * Põe a tela em dia toda vez que a aba volta a ficar visível.
 *
 * A Home é página de aba dentro do `ion-router-outlet`: o Ionic a mantém
 * montada enquanto a pessoa vai à ficha da prática, conclui e manda o
 * feedback. O que ficasse só no `onMounted` rodaria uma vez por sessão de app
 * — e o HOME-05 e o CHK-02 falam justamente do que acontece depois disso.
 */
onIonViewWillEnter(async () => {
  if (await conferirODia()) return;

  // HOME-05 / CTX-004 — a pessoa pode ter concluído a prática nesse meio
  // tempo, e a resposta que está na tela ainda diz que não praticou.
  await recarregarRecomendacao();
});

onMounted(conferirODia);
onMounted(carregarRevisao);

async function carregarRevisao() {
  try {
    const progresso = await buscarProgresso(checkin.dia ?? undefined);
    revisao.value = progresso.revisaoDeObjetivo ?? null;
  } catch {
    // A revisão é um extra: se a rede falhar, a Home segue inteira sem ela.
    revisao.value = null;
  }
}

async function responderRevisao(manter: boolean) {
  if (respondendoRevisao.value) return;
  respondendoRevisao.value = true;

  try {
    const resposta = await registrarRevisaoDeObjetivo(manter);
    revisao.value = null;
    if (!manter) router.push(resposta.irPara ?? '/tabs/eu/editar');
  } finally {
    respondendoRevisao.value = false;
  }
}

async function continuar() {
  if (!podeContinuar.value) return;

  for (const pergunta of perguntasDaVez.value) {
    await responder(pergunta.id, escolhas[pergunta.id] as string);
    delete escolhas[pergunta.id];
  }
  esquecerRecomendacao();
}

async function confirmarLocalDaDor() {
  if (!regiaoEscolhida.value) return;

  await informarLocalDaDor(regiaoEscolhida.value);
  regiaoEscolhida.value = null;
  esquecerRecomendacao();
}

/** Tocar em um cartão do resumo devolve aquela pergunta ao carrossel (CHK-04). */
function refazer(id: ChaveCheckin) {
  escolhas[id] = checkin.respostas[id];
  delete checkin.respostas[id];
  // Mudar a resposta sobre dor também joga fora a região informada antes.
  if (id === 'dor') {
    checkin.localDaDor = undefined;
    regiaoEscolhida.value = null;
  }
  // A recomendação anterior foi feita com outras respostas: não vale mais.
  esquecerRecomendacao();
}

async function atualizarPratica() {
  await marcarEnviado();
  await pedirRecomendacao();
}

function iniciarPratica() {
  // O player entra na Fase 5; por ora a pessoa vai para a ficha da aula.
  const id = recomendacao.value?.principal?.conteudo.id;
  router.push(id ? `/tabs/praticar/${id}` : '/tabs/praticar');
}

function irParaPerfil() {
  router.push('/tabs/eu');
}

/** CHK-07 — sem check-in não há recomendação; a pessoa vai à biblioteca. */
function escolherSozinho() {
  router.push('/tabs/praticar');
}
</script>

<style scoped>
/* O fundo (luz do alto + folhas) vem da regra de `ion-content.tela` no tema:
   é uma atmosfera só, igual em todas as abas. */

.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: calc(20px + var(--ion-safe-area-top, 0px)) 18px
    calc(18px + var(--ion-safe-area-bottom, 0px));
}

/* Cabeçalho */

.topo {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.saudacao {
  flex: 1;
  min-width: 0;
}

.titulo {
  margin: 0 0 6px;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.15;
  color: var(--life-texto);
}

.acolhimento {
  margin: 0;
  font-size: 0.82rem;
  font-style: italic;
  line-height: 1.4;
  color: var(--life-texto-medio);
}

.avatar {
  flex: none;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  padding: 0;
  background: var(--life-azul-profundo);
  border: 0;
  border-radius: 50%;
  color: #fff;
  font-size: 1.25rem;
  overflow: hidden;
}

.foto {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Blocos */

.bloco-titulo {
  margin: 0 0 12px;
  font-family: var(--life-serif);
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--life-azul-profundo);
}

/* Carrossel de perguntas */

.dupla + .dupla {
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px solid var(--life-borda);
}

.pergunta {
  margin: 0 0 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.95rem;
  color: var(--life-texto-medio);
}

.pergunta-icone {
  flex: none;
  font-size: 1.3rem;
  color: var(--life-verde-texto);
}

.opcoes {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.opcoes li {
  min-width: 0;
  display: flex;
}

.opcao {
  flex: 1;
  min-width: 0;
  display: grid;
  place-items: center;
  padding: 20px 6px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  color: var(--life-texto-medio);
  font-size: 0.82rem;
  line-height: 1.25;
  text-align: center;
}

.opcao.escolhida {
  background: var(--life-verde);
  border-color: var(--life-verde);
  color: #fff;
}

.continuar {
  margin-top: 14px;
  width: 100%;
  padding: 13px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.95rem;
  font-weight: 600;
  border: 0;
  border-radius: 999px;
}

.continuar[disabled] {
  opacity: 0.45;
}

.regioes {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.regioes li {
  min-width: 0;
  display: flex;
}

.regiao {
  padding: 13px 4px;
  font-size: 0.75rem;
}

.cuidado {
  margin: 14px 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--life-texto-suave);
}

/* Resumo das respostas */

.resumo {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.resumo li {
  min-width: 0;
  display: flex;
}

/* A dor ocupa a linha inteira: é a resposta que muda a segurança da prática. */
.resumo li.largo {
  grid-column: 1 / -1;
}

.resumo li.largo .cartao {
  flex-direction: row;
  justify-content: center;
  gap: 8px;
  padding: 11px 10px;
}

.cartao.atencao {
  background: var(--life-atencao-fundo);
  border-color: var(--life-atencao-borda);
}

.cartao {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 13px 5px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  text-align: center;
}

.cartao-icone {
  font-size: 1.4rem;
  color: var(--life-verde-texto);
}

.cartao-nome {
  font-size: 0.72rem;
  color: var(--life-texto);
}

.cartao-valor {
  font-size: 0.68rem;
  color: var(--life-texto-suave);
}

/* Tempo */

.tempos {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 7px;
}

.tempos li {
  min-width: 0;
  display: flex;
}

.tempo {
  flex: 1;
  min-width: 0;
  padding: 11px 2px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  color: var(--life-texto-medio);
  font-size: 0.85rem;
}

.tempo.escolhido {
  background: var(--life-verde);
  border-color: var(--life-verde);
  color: #fff;
}

.principal {
  margin-top: 14px;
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

.aviso {
  margin: 10px 0 0;
  text-align: center;
  font-size: 0.78rem;
  color: var(--life-texto-medio);
}

/* Prática de hoje */

.aviso-seguranca {
  margin: 0 0 12px;
  padding: 11px 13px;
  background: var(--life-atencao-fundo);
  border: 1px solid var(--life-atencao-borda);
  border-radius: var(--life-raio-pequeno);
  font-size: 0.8rem;
  line-height: 1.45;
  color: #6b5a42;
}

.pratica {
  padding: 18px 16px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
}

.pratica + .pratica {
  margin-top: 10px;
}

.pratica-tipo {
  margin: 0 0 4px;
  font-size: 0.66rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--life-verde-texto);
}

.pratica-titulo {
  margin: 0 0 4px;
  font-family: var(--life-serif);
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--life-texto);
}

.pratica-professor {
  margin: 0;
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.capa {
  margin-bottom: 12px;
}

.pratica-porque {
  margin: 12px 0 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.alternativa {
  background: transparent;
  border-style: dashed;
}

.concluida {
  margin: 0 0 12px;
  padding: 10px 13px;
  background: var(--life-creme);
  border-radius: var(--life-raio-pequeno);
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--life-texto-medio);
}

/* Cards secundários (HOME-04): menores que a prática, de propósito. */

.cards {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.cards li {
  min-width: 0;
  display: flex;
}

.card {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 8px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  text-align: center;
}

.card-icone {
  font-size: 1.5rem;
  color: var(--life-verde-texto);
}

.card-nome {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--life-texto);
}

.card-detalhe {
  font-size: 0.68rem;
  line-height: 1.35;
  color: var(--life-texto-suave);
}

/* Pergunta adaptativa (MOT-18) */

.opcoes.duas {
  grid-template-columns: repeat(2, 1fr);
}

.pergunta-adaptativa {
  margin: 0 0 6px;
  font-size: 0.95rem;
  line-height: 1.4;
  color: var(--life-texto);
}

.pergunta-porque {
  margin: 0 0 14px;
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--life-texto-suave);
}

.opcao[disabled] {
  opacity: 0.45;
}

/* Descoberta (HOME-06) */

.descoberta {
  background: transparent;
  border-style: dashed;
}

.pratica-tempo {
  margin: 0;
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.convite {
  margin: 12px 0 0;
  font-size: 0.76rem;
  line-height: 1.45;
  color: var(--life-texto-suave);
}

.secundario {
  margin-top: 12px;
  width: 100%;
  padding: 11px;
  background: transparent;
  border: 1px solid var(--life-verde);
  border-radius: 999px;
  color: var(--life-verde-texto);
  font-size: 0.88rem;
  font-weight: 600;
}

.escolher {
  align-self: center;
  padding: 6px 4px;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Ditado do dia */

.ditado {
  margin: 0;
  padding: 18px 16px;
  background: var(--life-creme);
  border-radius: var(--life-raio);
  text-align: center;
}

.ditado blockquote {
  margin: 0;
  font-family: var(--life-serif);
  font-size: 1rem;
  font-style: italic;
  line-height: 1.45;
  color: var(--life-texto);
}

.ditado figcaption {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(20, 48, 79, 0.12);
  font-size: 0.72rem;
  color: var(--life-texto-suave);
}
</style>
