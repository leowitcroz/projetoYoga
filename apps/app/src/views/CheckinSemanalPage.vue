<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Ayurveda
        </button>

        <h1 class="titulo">Check-in da semana</h1>
        <!-- AYV-02: três perguntas, uma vez por semana. Sono e energia não
             entram: o check-in de todo dia já os tem, e perguntar duas vezes
             a mesma coisa gasta a paciência de quem responde. -->
        <p class="subtitulo">
          Três perguntas, uma vez por semana. Elas afinam a leitura ayurvédica — sono e energia
          continuam vindo do seu check-in de cada dia.
        </p>

        <p v-if="erro" class="erro">{{ erro }}</p>

        <section
          v-for="pergunta in PERGUNTAS"
          :key="pergunta.id"
          class="bloco"
          :data-pergunta="pergunta.id"
        >
          <h2 class="bloco-titulo">{{ pergunta.titulo }}</h2>
          <p class="ajuda">{{ pergunta.ajuda }}</p>

          <ul class="opcoes">
            <li v-for="opcao in pergunta.opcoes" :key="opcao.id">
              <button
                type="button"
                class="opcao"
                :class="{ marcada: marcada(pergunta.id, opcao.id) }"
                :data-opcao="opcao.id"
                @click="escolher(pergunta.id, opcao.id)"
              >
                {{ opcao.nome }}
              </button>
            </li>
          </ul>
        </section>

        <button
          type="button"
          class="botao"
          data-acao="enviar"
          :disabled="!completo || enviando"
          @click="enviar"
        >
          {{ enviando ? 'Enviando...' : 'Enviar' }}
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { enviarCheckinSemanal } from '@/servicos/ayurveda';

const PERGUNTAS = [
  {
    id: 'apetite',
    titulo: 'Como esteve a sua fome nesta semana?',
    ajuda: 'O apetite é uma das leituras de agni, o fogo digestivo.',
    opcoes: [
      { id: 'irregular', nome: 'Irregular — às vezes some' },
      { id: 'normal', nome: 'Normal, nas horas de sempre' },
      { id: 'intensa', nome: 'Muito intensa' },
    ],
  },
  {
    id: 'intestino',
    titulo: 'E o intestino?',
    ajuda: 'Pergunta tradicional do Ayurveda, e não um exame.',
    opcoes: [
      { id: 'ressecado', nome: 'Ressecado' },
      { id: 'normal', nome: 'Normal' },
      { id: 'solto', nome: 'Solto' },
    ],
  },
  {
    id: 'sinais',
    titulo: 'Algum destes apareceu na semana?',
    ajuda: 'Pode marcar os dois, ou nenhum.',
    opcoes: [
      { id: 'calor', nome: 'Calor em excesso' },
      { id: 'azia', nome: 'Azia ou queimação' },
    ],
  },
] as const;

const router = useRouter();

const apetite = ref('');
const intestino = ref('');
const sinais = ref<string[]>([]);
const enviando = ref(false);
const erro = ref('');

// Os sinais são opcionais — "nenhum" é resposta —, as duas primeiras não.
const completo = computed(() => apetite.value !== '' && intestino.value !== '');

function marcada(pergunta: string, opcao: string): boolean {
  if (pergunta === 'apetite') return apetite.value === opcao;
  if (pergunta === 'intestino') return intestino.value === opcao;
  return sinais.value.includes(opcao);
}

function escolher(pergunta: string, opcao: string): void {
  if (pergunta === 'apetite') {
    apetite.value = opcao;
    return;
  }
  if (pergunta === 'intestino') {
    intestino.value = opcao;
    return;
  }

  // Tocar de novo desmarca: é o mesmo gesto do check-in diário (CHK-04).
  sinais.value = sinais.value.includes(opcao)
    ? sinais.value.filter((marcado) => marcado !== opcao)
    : [...sinais.value, opcao];
}

async function enviar(): Promise<void> {
  if (!completo.value) return;
  enviando.value = true;
  erro.value = '';

  try {
    await enviarCheckinSemanal({
      apetite: apetite.value,
      intestino: intestino.value,
      sinais: sinais.value,
    });
    await router.push('/tabs/ayurveda/meu');
  } catch {
    erro.value = 'Não foi possível enviar agora. Tente de novo.';
  } finally {
    enviando.value = false;
  }
}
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
  margin: 0;
  font-family: var(--life-fonte-titulo);
  font-size: 1.6rem;
  color: var(--life-azul);
}

.subtitulo {
  margin: 4px 0 18px;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--life-cinza-texto);
}

.bloco {
  margin-bottom: 14px;
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(14, 48, 80, 0.08);
}

.bloco-titulo {
  margin: 0 0 4px;
  font-size: 0.95rem;
  color: var(--life-azul);
}

.ajuda {
  margin: 0 0 12px;
  font-size: 0.82rem;
  color: var(--life-cinza-texto);
}

.opcoes {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.opcao {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid rgba(14, 48, 80, 0.15);
  border-radius: 12px;
  background: #fff;
  font-size: 0.9rem;
  color: var(--life-azul);
  text-align: left;
  cursor: pointer;
}

.opcao.marcada {
  border-color: var(--life-verde);
  background: #eaf4ec;
  color: var(--life-verde-texto);
  font-weight: 600;
}

.erro {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: #a33;
}

.botao {
  width: 100%;
  margin-top: 8px;
  padding: 13px;
  border: 0;
  border-radius: 999px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.95rem;
  cursor: pointer;
}

.botao:disabled {
  opacity: 0.5;
}
</style>
