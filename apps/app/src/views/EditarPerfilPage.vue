<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Editar perfil</h1>
        <p class="subtitulo">
          Tudo o que você respondeu no cadastro pode mudar. A prática do dia seguinte já considera a
          mudança.
        </p>

        <p v-if="carregando" class="recado">Carregando...</p>

        <template v-else>
          <!-- ONB-01 -->
          <section class="bloco" data-bloco="objetivos">
            <h2 class="bloco-titulo">Seus objetivos</h2>
            <p class="explicacao">
              O primeiro que você escolher é o principal; os outros dois entram como secundários.
            </p>
            <ul class="opcoes">
              <li v-for="id in OBJETIVOS" :key="id">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: objetivos.includes(id) }"
                  :data-objetivo="id"
                  @click="alternarObjetivo(id)"
                >
                  {{ NOME_DO_OBJETIVO[id] }}
                  <span v-if="objetivos[0] === id" class="etiqueta">principal</span>
                </button>
              </li>
            </ul>
          </section>

          <!-- ONB-02 -->
          <section class="bloco" data-bloco="experiencia">
            <h2 class="bloco-titulo">Sua experiência</h2>
            <p class="explicacao">Uma resposta por área. Deixar em branco também é resposta.</p>
            <ul class="areas">
              <li v-for="area in AREAS" :key="area" class="area" :data-area="area">
                <span class="area-nome">{{ NOME_DA_AREA[area] }}</span>
                <span class="niveis">
                  <button
                    v-for="nivel in NIVEIS"
                    :key="nivel"
                    type="button"
                    class="nivel"
                    :class="{ marcado: experiencia[area] === nivel }"
                    :data-nivel="nivel"
                    @click="escolherNivel(area, nivel)"
                  >
                    {{ NOME_DO_NIVEL[nivel] }}
                  </button>
                </span>
              </li>
            </ul>
          </section>

          <!-- ONB-05. Dosha é dado de saúde, e esta tela é da própria pessoa. -->
          <section class="bloco" data-bloco="ayurveda">
            <h2 class="bloco-titulo">Seu Ayurveda</h2>
            <p class="explicacao">
              Leitura tradicional, e uma estimativa: é ponto de partida, não laudo.
            </p>
            <ul class="opcoes">
              <li v-for="id in CONSTITUICOES" :key="id">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: constituicao === id }"
                  :data-constituicao="id"
                  @click="constituicao = constituicao === id ? '' : id"
                >
                  {{ NOME_DA_CONSTITUICAO[id] }}
                </button>
              </li>
            </ul>
            <ul class="opcoes">
              <li v-for="id in ESTADOS" :key="id">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: estadoAtual === id }"
                  :data-estado="id"
                  @click="estadoAtual = estadoAtual === id ? '' : id"
                >
                  {{ NOME_DO_ESTADO[id] }}
                </button>
              </li>
            </ul>
          </section>

          <!-- ONB-06 -->
          <section class="bloco" data-bloco="preferencias">
            <h2 class="bloco-titulo">Suas preferências</h2>
            <h3 class="sub">Estilos</h3>
            <ul class="opcoes">
              <li v-for="estilo in ESTILOS" :key="estilo">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: estilos.includes(estilo) }"
                  :data-estilo="estilo"
                  @click="alternarEstilo(estilo)"
                >
                  {{ estilo }}
                </button>
              </li>
            </ul>

            <h3 class="sub">Temas</h3>
            <ul class="opcoes">
              <li v-for="tema in TEMAS" :key="tema">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: temas.includes(tema) }"
                  :data-tema="tema"
                  @click="alternarTema(tema)"
                >
                  {{ tema }}
                </button>
              </li>
            </ul>

            <h3 class="sub">Horário preferido</h3>
            <ul class="opcoes">
              <li v-for="id in HORARIOS" :key="id">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: horarioPreferido === id }"
                  :data-horario="id"
                  @click="horarioPreferido = horarioPreferido === id ? '' : id"
                >
                  {{ NOME_DO_HORARIO[id] }}
                </button>
              </li>
            </ul>
          </section>

          <!-- JOR-002 -->
          <section class="bloco" data-bloco="meta">
            <h2 class="bloco-titulo">Sua meta semanal</h2>
            <p class="explicacao">
              Quantas práticas por semana você quer fazer. Serve para você se situar, não para
              cobrar: uma semana mais vazia não apaga as outras.
            </p>
            <ul class="opcoes">
              <li v-for="quantas in METAS_SEMANAIS" :key="quantas">
                <button
                  type="button"
                  class="opcao"
                  :class="{ marcado: meta === quantas }"
                  :data-meta="quantas"
                  @click="meta = meta === quantas ? null : quantas"
                >
                  {{ quantas }}
                </button>
              </li>
            </ul>
          </section>

          <!-- ONB-06, segunda metade -->
          <section class="bloco" data-bloco="alergias">
            <h2 class="bloco-titulo">Alergias e intolerâncias</h2>
            <p class="explicacao">
              Receitas com o que você não pode comer deixam de aparecer na Cozinha. Você pode ligar
              a exibição delas lá, com o aviso à vista.
            </p>
            <seletor-de-alergias v-model="alergias" />
          </section>

          <!--
            PRIV-02: a saúde não aparece aqui. "Editar perfil" se abre em
            qualquer lugar — no ônibus, com alguém ao lado —, e a lista de
            condições é a informação mais sensível que o app guarda. O bloco
            diz quantas, e leva para a etapa própria.
          -->
          <section class="bloco" data-bloco="saude">
            <h2 class="bloco-titulo">Sua saúde</h2>
            <p class="explicacao">{{ textoDaSaude }}</p>
            <button
              type="button"
              class="ir"
              data-acao="editar-saude"
              @click="router.push('/onboarding/saude?editar=1')"
            >
              {{ saudeDisponivel ? 'Rever minhas condições' : 'Responder sobre minha saúde' }}
            </button>
          </section>

          <p v-if="erro" class="erro">{{ erro }}</p>
          <p v-if="salvo" class="feito">Perfil salvo.</p>

          <button
            type="button"
            class="salvar"
            data-acao="salvar"
            :disabled="salvando"
            @click="salvar"
          >
            {{ salvando ? 'Salvando...' : 'Salvar' }}
          </button>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import SeletorDeAlergias from '@/components/SeletorDeAlergias.vue';
import {
  AREAS,
  CONSTITUICOES,
  ESTADOS,
  ESTILOS,
  HORARIOS,
  METAS_SEMANAIS,
  NIVEIS,
  NOME_DA_AREA,
  NOME_DA_CONSTITUICAO,
  NOME_DO_ESTADO,
  NOME_DO_HORARIO,
  NOME_DO_NIVEL,
  NOME_DO_OBJETIVO,
  OBJETIVOS,
  TEMAS,
} from '@/dados/onboarding';
import { buscarPerfilCompleto, contarCondicoes, salvarPerfil } from '@/servicos/eu';

/**
 * "Editar perfil" (EU-04) — editar tudo o que o cadastro perguntou.
 *
 * Até aqui a tela editava só alergias. O resto das respostas ficava preso no
 * cadastro: quem escolheu "dormir melhor" em setembro continuava recebendo
 * prática para dormir em dezembro, sem jeito de dizer que mudou.
 *
 * **Saúde é a exceção**, e de propósito: fica atrás de um atalho, e o que
 * aparece é a contagem (PRIV-02).
 */

const router = useRouter();

const objetivos = ref<string[]>([]);
const experiencia = ref<Record<string, string>>({});
const constituicao = ref('');
const estadoAtual = ref('');
const estilos = ref<string[]>([]);
const temas = ref<string[]>([]);
const horarioPreferido = ref('');
const meta = ref<number | null>(null);
const alergias = ref<string[]>([]);
const condicoes = ref<number | null>(null);

const carregando = ref(true);
const salvando = ref(false);
const salvo = ref(false);
const erro = ref('');

const saudeDisponivel = computed(() => condicoes.value !== null);

const textoDaSaude = computed(() => {
  if (condicoes.value === null) {
    return 'Você ainda não autorizou o uso de dados de saúde. Sem eles, as recomendações ficam mais conservadoras.';
  }
  if (condicoes.value === 0) return 'Nenhuma condição marcada.';
  return condicoes.value === 1 ? '1 condição marcada.' : `${condicoes.value} condições marcadas.`;
});

/** O máximo do ONB-01: um principal e dois secundários. */
const MAXIMO_DE_OBJETIVOS = 3;

function alternarObjetivo(id: string): void {
  const atuais = objetivos.value;
  if (atuais.includes(id)) {
    objetivos.value = atuais.filter((item) => item !== id);
    return;
  }
  if (atuais.length >= MAXIMO_DE_OBJETIVOS) return;
  // A ordem do toque é a ordem da importância, como no cadastro.
  objetivos.value = [...atuais, id];
}

function escolherNivel(area: string, nivel: string): void {
  const atual = { ...experiencia.value };
  // Tocar de novo no nível escolhido o desmarca.
  if (atual[area] === nivel) delete atual[area];
  else atual[area] = nivel;
  experiencia.value = atual;
}

function alternarEstilo(estilo: string): void {
  estilos.value = alternar(estilos.value, estilo);
}

function alternarTema(tema: string): void {
  temas.value = alternar(temas.value, tema);
}

function alternar(lista: string[], item: string): string[] {
  return lista.includes(item) ? lista.filter((atual) => atual !== item) : [...lista, item];
}

async function carregar(): Promise<void> {
  try {
    const perfil = await buscarPerfilCompleto();
    objetivos.value = [
      ...(perfil.objetivoPrincipal ? [perfil.objetivoPrincipal] : []),
      ...(perfil.objetivosSecundarios ?? []),
    ];
    experiencia.value = { ...(perfil.experiencia ?? {}) };
    constituicao.value = perfil.constituicao ?? '';
    estadoAtual.value = perfil.estadoAtual ?? '';
    estilos.value = [...(perfil.estilos ?? [])];
    temas.value = [...(perfil.temas ?? [])];
    horarioPreferido.value = perfil.horarioPreferido ?? '';
    meta.value = perfil.frequenciaDesejada ?? null;
    alergias.value = [...(perfil.alergias ?? [])];

    // `null` quando não há consentimento: a tela diz isso em vez de "nenhuma".
    condicoes.value = await contarCondicoes();
  } catch {
    erro.value = 'Não foi possível carregar o seu perfil agora.';
  } finally {
    carregando.value = false;
  }
}

async function salvar(): Promise<void> {
  salvando.value = true;
  salvo.value = false;
  erro.value = '';
  try {
    await salvarPerfil({
      objetivoPrincipal: objetivos.value[0],
      objetivosSecundarios: objetivos.value.slice(1),
      experiencia: experiencia.value,
      constituicao: constituicao.value || undefined,
      estadoAtual: estadoAtual.value || undefined,
      estilos: estilos.value,
      temas: temas.value,
      horarioPreferido: horarioPreferido.value || undefined,
      frequenciaDesejada: meta.value ?? undefined,
      alergias: alergias.value,
      alergiasRespondido: true,
    });
    salvo.value = true;
  } catch {
    erro.value = 'Não foi possível salvar agora. Tente de novo.';
  } finally {
    salvando.value = false;
  }
}

void carregar();
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(18px + var(--ion-safe-area-top, 0px)) 18px 28px;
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
  margin: 0;
  font-family: var(--life-fonte-titulo);
  font-size: 1.6rem;
  color: var(--life-azul);
}

.subtitulo {
  margin: 4px 0 18px;
  font-size: 0.9rem;
  color: var(--life-cinza-texto);
}

.bloco {
  margin-bottom: 18px;
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(14, 48, 80, 0.08);
}

.bloco-titulo {
  margin: 0 0 4px;
  font-size: 1rem;
  color: var(--life-azul);
}

.sub {
  margin: 14px 0 6px;
  font-size: 0.85rem;
  color: var(--life-azul);
}

.explicacao {
  margin: 0 0 12px;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--life-cinza-texto);
}

.opcoes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.opcao {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid var(--life-borda);
  border-radius: 999px;
  background: none;
  color: var(--life-azul);
  font-size: 0.85rem;
  cursor: pointer;
}

.opcao.marcado {
  border-color: var(--life-verde-texto);
  background: var(--life-verde-claro);
  color: var(--life-verde-texto);
}

.etiqueta {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.areas {
  margin: 0;
  padding: 0;
  list-style: none;
}

.area {
  margin-bottom: 12px;
}

.area-nome {
  display: block;
  margin-bottom: 6px;
  font-size: 0.85rem;
  color: var(--life-azul);
}

.niveis {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.nivel {
  padding: 6px 10px;
  border: 1px solid var(--life-borda);
  border-radius: 999px;
  background: none;
  color: var(--life-cinza-texto);
  font-size: 0.78rem;
  cursor: pointer;
}

.nivel.marcado {
  border-color: var(--life-verde-texto);
  background: var(--life-verde-claro);
  color: var(--life-verde-texto);
}

.ir {
  width: 100%;
  padding: 11px;
  border: 1px solid var(--life-azul);
  border-radius: 12px;
  background: none;
  color: var(--life-azul);
  font-size: 0.88rem;
  cursor: pointer;
}

.salvar {
  width: 100%;
  padding: 14px;
  border: 0;
  border-radius: 999px;
  background: var(--life-azul);
  color: #fff;
  font-size: 0.95rem;
  cursor: pointer;
}

.salvar:disabled {
  opacity: 0.6;
}

.recado {
  margin: 24px 0;
  color: var(--life-cinza-texto);
  font-size: 0.95rem;
}

.erro {
  margin: 0 0 10px;
  font-size: 0.85rem;
  color: #a33;
}

.feito {
  margin: 0 0 10px;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}
</style>
