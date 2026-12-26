<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Minha jornada</h1>

        <p v-if="carregando" class="recado">Carregando...</p>
        <p v-else-if="erro" class="recado">{{ erro }}</p>

        <template v-else-if="frases.length > 0">
          <p class="abertura">O que o seu uso recente mostra:</p>

          <ul class="observacoes">
            <li
              v-for="frase in frases"
              :key="frase.id"
              class="observacao"
              :data-observacao="frase.id"
            >
              <ion-icon :icon="frase.icone" class="observacao-icone" />
              <span>{{ frase.texto }}</span>
            </li>
          </ul>

          <p class="rodape">
            São observações do que você praticou, não conclusões sobre você. Quem conhece o seu dia
            é você.
          </p>
        </template>

        <p v-else class="recado" data-vazio>
          Sua jornada começa a aparecer aqui depois de algumas práticas. Nada a fazer: é só praticar
          no seu ritmo.
        </p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage, onIonViewWillEnter } from '@ionic/vue';
import {
  chevronBackOutline,
  calendarOutline,
  flowerOutline,
  moonOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
import type { ObservacaoDaJornada } from '@life/shared';
import { buscarJornada } from '@/servicos/eu';
import { NOME_DA_MODALIDADE } from '@/servicos/catalogo';

/**
 * "Minha jornada" (EU-02).
 *
 * O motor devolve observações — `{ id: 'OBS-horario', valor: 'noite' }` — e é
 * esta tela que as transforma em frase. A divisão existe para a seção 9 ter um
 * lugar só onde é conferida, e é aqui.
 *
 * As três regras que mandam no texto daqui:
 *
 * 1. **Nunca afirmar causa.** "Você tem praticado mais à noite", nunca "a
 *    noite tem funcionado melhor para você" — o app observa o horário, não
 *    sabe o efeito dele.
 * 2. **Nunca cobrar.** A retomada celebra a volta e não menciona o tamanho da
 *    pausa: dizer "dez dias sem praticar" é um boletim, e o JOR-002 já decidiu
 *    que não há punição por falha.
 * 3. **Nenhuma porcentagem**, como no EU-01: precisão matemática sobre hábito
 *    é falsa, e a seção 9 a proíbe.
 */

const router = useRouter();
const observacoes = ref<ObservacaoDaJornada[]>([]);
const carregando = ref(true);
const erro = ref('');

const DURACOES: Record<string, string> = {
  'ate-20': 'as práticas mais curtas, de até 20 minutos',
  '20-30': 'as práticas de 20 a 30 minutos',
  '30-45': 'as práticas de 30 a 45 minutos',
  '45-mais': 'as práticas mais longas, de 45 minutos ou mais',
};

const PERIODOS: Record<string, string> = {
  manha: 'de manhã',
  tarde: 'à tarde',
  noite: 'à noite',
};

interface Frase {
  id: string;
  texto: string;
  icone: string;
}

/**
 * Escreve a frase de uma observação, ou devolve nada.
 *
 * Devolver nada é o caso de uma observação que esta versão do app não sabe
 * escrever — o motor pode ganhar uma antes da tela. Melhor não mostrar do que
 * mostrar uma frase com um buraco no meio.
 */
function escrever(observacao: ObservacaoDaJornada): Frase | undefined {
  switch (observacao.id) {
    case 'OBS-duracao': {
      const duracao = DURACOES[observacao.valor];
      if (!duracao) return undefined;
      return {
        id: observacao.id,
        texto: `Você tem concluído mais ${duracao}.`,
        icone: timeOutline,
      };
    }
    case 'OBS-horario': {
      const periodo = PERIODOS[observacao.valor];
      if (!periodo) return undefined;
      return {
        id: observacao.id,
        texto: `Você tem praticado mais ${periodo}.`,
        icone: moonOutline,
      };
    }
    case 'OBS-modalidade': {
      // O motor devolve o código do banco (`nidra`, `meditacao`). Quem lê é
      // gente: o nome vem do mesmo mapa que o resto do app usa.
      const modalidade = NOME_DA_MODALIDADE[observacao.valor];
      if (!modalidade) return undefined;
      return {
        id: observacao.id,
        texto: `A modalidade que mais aparece nas suas práticas é ${modalidade}.`,
        icone: flowerOutline,
      };
    }
    case 'OBS-constancia': {
      const dias = Number(observacao.valor);
      if (!Number.isFinite(dias) || dias <= 0) return undefined;
      return {
        id: observacao.id,
        texto:
          dias === 1
            ? 'Você praticou em um dia no último mês.'
            : `Você praticou em ${dias} dias no último mês.`,
        icone: calendarOutline,
      };
    }
    case 'OBS-retomada':
      // Sem o número de dias, de propósito: a pausa não é o assunto.
      return {
        id: observacao.id,
        texto: 'Você voltou a praticar depois de um intervalo. Que bom ter você de volta.',
        icone: refreshOutline,
      };
    default:
      return undefined;
  }
}

const frases = ref<Frase[]>([]);

async function carregar() {
  carregando.value = true;
  erro.value = '';
  try {
    const jornada = await buscarJornada();
    observacoes.value = jornada.observacoes;
    frases.value = jornada.observacoes
      .map(escrever)
      .filter((frase): frase is Frase => frase !== undefined);
  } catch {
    erro.value = 'Não conseguimos carregar a sua jornada agora.';
  } finally {
    carregando.value = false;
  }
}

onIonViewWillEnter(carregar);
void carregar();
</script>

<style scoped>
.tela {
  --background: var(--life-fundo);
}

.conteudo {
  padding: 16px 16px 32px;
}

.voltar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  background: none;
  border: 0;
  font-size: 0.94rem;
  color: var(--life-azul);
}

.titulo {
  margin: 12px 0 4px;
  font-size: 1.5rem;
  color: var(--life-azul);
}

.abertura {
  margin: 0 0 16px;
  font-size: 0.94rem;
  color: var(--life-texto-suave);
}

.recado {
  margin: 16px 0;
  font-size: 0.94rem;
  color: var(--life-texto-suave);
}

.observacoes {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.observacao {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: 14px;
  font-size: 0.94rem;
}

.observacao-icone {
  flex: 0 0 auto;
  margin-top: 2px;
  font-size: 1.125rem;
  color: var(--life-verde);
}

.rodape {
  margin: 20px 0 0;
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}
</style>
