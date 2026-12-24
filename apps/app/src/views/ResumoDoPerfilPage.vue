<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <header class="topo">
          <button type="button" class="voltar" aria-label="Voltar" @click="router.back()">
            <ion-icon :icon="chevronBackOutline" />
          </button>

          <h1 class="titulo">Seu perfil está pronto</h1>
          <p class="subtitulo">
            Confira o que você respondeu. Toque em qualquer linha para mudar — e tudo continua
            alterável depois, em Eu.
          </p>
        </header>

        <ul class="linhas">
          <li v-for="linha in linhas" :key="linha.passo">
            <button
              type="button"
              class="linha"
              :data-etapa="String(linha.passo)"
              @click="router.push(linha.rota)"
            >
              <span class="linha-nome">{{ linha.nome }}</span>
              <span class="linha-valor" :class="{ vazio: !linha.valor }">
                {{ linha.valor || 'Não respondido' }}
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
        </ul>

        <button type="button" class="continuar" data-acao="continuar" @click="continuar">
          Criar minha conta
          <ion-icon :icon="arrowForwardOutline" />
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { arrowForwardOutline, chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ETAPAS,
  NOME_DA_AREA,
  NOME_DA_CONSTITUICAO,
  NOME_DO_ESTADO,
  NOME_DO_HORARIO,
  NOME_DO_NIVEL,
  NOME_DO_OBJETIVO,
} from '@/dados/onboarding';
import { carregarRespostasSalvas, respostas } from '@/servicos/respostas';

/**
 * Resumo do perfil antes de criar a conta (ONB-07).
 *
 * As respostas ainda estão no aparelho — não há conta para guardá-las — então
 * a tela lê de lá ao abrir, e não da memória desta sessão: a pessoa pode ter
 * fechado o app no meio do onboarding (ONB-08).
 */

const router = useRouter();
const pronto = ref(false);

onMounted(async () => {
  await carregarRespostasSalvas();
  pronto.value = true;
});

function nomes(mapa: Record<string, string>, valores: string[] | undefined): string {
  return (valores ?? []).map((valor) => mapa[valor] ?? valor).join(' · ');
}

const objetivos = computed(() => {
  void pronto.value;
  const { objetivoPrincipal, objetivosSecundarios } = respostas.onboarding;
  const todos = [objetivoPrincipal, ...(objetivosSecundarios ?? [])].filter(
    (item): item is string => Boolean(item),
  );
  return nomes(NOME_DO_OBJETIVO, todos);
});

const experiencia = computed(() => {
  void pronto.value;
  const porArea = respostas.onboarding.experiencia ?? {};
  return Object.entries(porArea)
    .map(([area, nivel]) => `${NOME_DA_AREA[area] ?? area}: ${NOME_DO_NIVEL[nivel] ?? nivel}`)
    .join(' · ');
});

/**
 * PRIV-02 — a linha de saúde diz quantas condições, não quais.
 *
 * O resumo é uma tela de conferência, aberta em qualquer lugar onde a pessoa
 * esteja com o celular. Quem quiser rever o que marcou entra na etapa.
 */
const saude = computed(() => {
  void pronto.value;
  const quantas = respostas.saude?.condicoes.length ?? 0;
  if (respostas.saude === null) return '';
  if (quantas === 0) return 'Nenhuma condição marcada';
  return quantas === 1 ? '1 condição marcada' : `${quantas} condições marcadas`;
});

const ayurveda = computed(() => {
  void pronto.value;
  const { constituicao, estadoAtual } = respostas.onboarding;
  return [
    constituicao ? (NOME_DA_CONSTITUICAO[constituicao] ?? constituicao) : '',
    estadoAtual ? (NOME_DO_ESTADO[estadoAtual] ?? estadoAtual) : '',
  ]
    .filter(Boolean)
    .join(' · ');
});

const preferencias = computed(() => {
  void pronto.value;
  const { estilos, temas, horarioPreferido } = respostas.onboarding;
  return [
    ...(estilos ?? []),
    ...(temas ?? []),
    horarioPreferido ? (NOME_DO_HORARIO[horarioPreferido] ?? horarioPreferido) : '',
  ]
    .filter(Boolean)
    .join(' · ');
});

const alergias = computed(() => {
  void pronto.value;
  const { alergias: lista, alergiasRespondido } = respostas.onboarding;
  if (!alergiasRespondido) return '';
  return lista && lista.length > 0 ? lista.join(' · ') : 'Nenhuma alergia';
});

const VALORES: Record<number, () => string> = {
  1: () => objetivos.value,
  2: () => experiencia.value,
  3: () => saude.value,
  4: () => ayurveda.value,
  5: () => preferencias.value,
  6: () => alergias.value,
};

/**
 * Uma linha por etapa respondida.
 *
 * A etapa de saúde some quando a pessoa pulou: quem pulou não tem o que
 * resumir, e uma linha vazia dizendo "saúde" é pior do que linha nenhuma —
 * parece que o app perdeu a resposta.
 */
const linhas = computed(() =>
  ETAPAS.filter((etapa) => etapa.passo !== 3 || saude.value !== '').map((etapa) => ({
    ...etapa,
    valor: VALORES[etapa.passo]?.() ?? '',
  })),
);

function continuar() {
  router.push('/criar-conta');
}
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: calc(20px + var(--ion-safe-area-top, 0px)) 18px
    calc(18px + var(--ion-safe-area-bottom, 0px));
}

.voltar {
  padding: 4px;
  margin-bottom: 10px;
  background: none;
  border: 0;
  color: var(--life-texto-medio);
  font-size: 1.3rem;
}

.titulo {
  margin: 0 0 8px;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--life-texto);
}

.subtitulo {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--life-texto-medio);
}

.linhas {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.linha {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 10px;
  padding: 14px 14px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio);
  text-align: left;
}

.linha-nome {
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.linha-valor {
  grid-column: 1;
  font-size: 0.9rem;
  line-height: 1.4;
  color: var(--life-texto);
}

.linha-valor.vazio {
  color: var(--life-texto-suave);
  font-style: italic;
}

.seta {
  grid-row: 1 / -1;
  grid-column: 2;
  font-size: 1.1rem;
  color: var(--life-texto-suave);
}

.continuar {
  margin-top: auto;
  width: 100%;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.95rem;
  font-weight: 600;
  border: 0;
  border-radius: 999px;
}
</style>
