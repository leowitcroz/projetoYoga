<template>
  <MolduraDaGestao titulo="Pesos do motor" :subtitulo="SUBTITULO">
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>

    <template v-else-if="config">
      <p class="versao">Valendo agora: {{ versao }}</p>

      <!--
        Decisão 4 da seção 12: esta é a única tela da fase que não precisa ser
        confortável no celular. Utilizável sim — e é, porque cada peso é um
        campo numa coluna só. Mas ela é de ajuste fino, feita para ser aberta
        com calma, e isso costuma acontecer num computador.
      -->
      <SecaoDoFormulario
        v-for="grupo in GRUPOS_DE_PESO"
        :key="grupo.chave"
        :titulo="grupo.titulo"
        :ajuda="grupo.ajuda"
      >
        <div v-for="campo in grupo.campos" :key="campo.chave" class="peso">
          <CampoDeTexto
            :model-value="String(pesosDe(grupo.chave)[campo.chave] ?? 0)"
            :rotulo="campo.nome"
            :data-peso="`${grupo.chave}-${campo.chave}`"
            @update:model-value="definirPeso(grupo.chave, campo.chave, $event)"
          />
        </div>

        <p
          v-if="somaDe(grupo.chave) !== 100"
          class="gestao-erro"
          role="alert"
          :data-soma-errada="grupo.chave"
        >
          Soma: {{ somaDe(grupo.chave) }}. Precisa ser 100 para salvar.
        </p>
        <p v-else class="soma-certa" :data-soma="grupo.chave">Soma: 100.</p>
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Outros parâmetros"
        ajuda="Estes não precisam somar nada. As regras de segurança (SEG-*) e de estado (EST-*) vêm da Matriz Técnica e não se editam por aqui."
      >
        <CampoDeTexto
          v-for="campo in OUTROS"
          :key="campo.chave"
          :model-value="String(outrosDe(campo.ler)[campo.chave] ?? 0)"
          :rotulo="campo.nome"
          :data-parametro="campo.chave"
          @update:model-value="definirOutro(campo.ler, campo.chave, $event)"
        />
      </SecaoDoFormulario>

      <p v-if="erro" class="gestao-erro" role="alert">{{ erro }}</p>
      <p v-if="recado" class="recado">{{ recado }}</p>

      <div class="rodape">
        <ion-button expand="block" data-salvar :disabled="salvando" @click="salvar">
          {{ salvando ? 'Salvando…' : 'Salvar como nova versão' }}
        </ion-button>
        <p v-if="!podeSalvar" class="aviso">Os dois grupos precisam somar 100.</p>
      </div>

      <SecaoDoFormulario
        titulo="Histórico"
        ajuda="Voltar a uma versão não apaga as seguintes: cria uma nova com o conteúdo daquela. Nada aqui é reescrito."
      >
        <div v-for="item in versoes" :key="item.versao" class="linha-versao">
          <div>
            <strong>{{ item.versao }}</strong>
            <span class="detalhe">
              {{ quando(item.criadoEm) }}
              <template v-if="item.autor"> · {{ item.autor.nome }}</template>
              <template v-if="item.vigente"> · valendo agora</template>
            </span>
          </div>
          <ion-button
            v-if="!item.vigente"
            size="small"
            fill="outline"
            :data-reverter="item.versao"
            @click="revertendo = item.versao"
          >
            Voltar a esta
          </ion-button>
        </div>

        <div v-if="revertendo" class="confirmacao">
          <p>
            Voltar para a {{ revertendo }}? Isso cria uma versão nova com o conteúdo dela, e as
            recomendações a partir de agora passam a usá-la.
          </p>
          <ion-button size="small" data-confirmar-reversao @click="voltar">
            Sim, voltar para a {{ revertendo }}
          </ion-button>
          <ion-button size="small" fill="clear" @click="revertendo = ''">Não</ion-button>
        </div>
      </SecaoDoFormulario>
    </template>

    <p v-else class="gestao-vazio">{{ erro || 'Não foi possível carregar os pesos.' }}</p>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, onMounted, ref } from 'vue';

import CampoDeTexto from '../componentes/CampoDeTexto.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import SecaoDoFormulario from '../componentes/SecaoDoFormulario.vue';
import {
  GRUPOS_DE_PESO,
  configVigente,
  corpoEditavel,
  listarVersoes,
  reverterPara,
  salvarConfig,
  somar,
  type ConfigDoMotor,
  type PesosDaCozinha,
  type PesosDoRanking,
  type VersaoDoMotor,
} from '../servicos/motor';

/**
 * Os pesos do motor (F6.5.12, ADM-08).
 *
 * Mudar um número aqui muda a recomendação de todo mundo, de uma vez — por
 * isso nada é reescrito: cada alteração vira uma versão nova, e voltar atrás
 * é criar outra versão com o conteúdo da antiga.
 *
 * Só o admin abre. O papel que a navegação lê vem do aparelho, e quem tem o
 * aparelho pode editá-lo: quem recusa de verdade é a API, a cada pedido.
 */
const SUBTITULO =
  'O que decide a prática e a receita do dia. Cada alteração vira uma versão nova: nada é reescrito, e dá para voltar atrás.';

const config = ref<ConfigDoMotor | null>(null);
const versao = ref('');
const versoes = ref<VersaoDoMotor[]>([]);
const carregando = ref(true);
const salvando = ref(false);
const erro = ref('');
const recado = ref('');
const revertendo = ref('');

/** Os parâmetros que não somam 100. Ficam numa lista para a tela não repetir. */
const OUTROS: {
  nome: string;
  chave: string;
  ler: (c: ConfigDoMotor) => Record<string, number>;
}[] = [
  {
    nome: 'Bônus de continuidade na trilha',
    chave: 'continuidade',
    ler: (c) => c.modificadores as unknown as Record<string, number>,
  },
  {
    nome: 'Penalidade: repetiu ontem',
    chave: 'repeticaoOntem',
    ler: (c) => c.modificadores as unknown as Record<string, number>,
  },
  {
    nome: 'Penalidade: repetiu em três dias',
    chave: 'repeticaoTresDias',
    ler: (c) => c.modificadores as unknown as Record<string, number>,
  },
  {
    nome: 'Fatia de descoberta (0 a 1)',
    chave: 'fatiaDeDescoberta',
    ler: (c) => c.modificadores as unknown as Record<string, number>,
  },
  {
    nome: 'Tolerância de tempo (min)',
    chave: 'tolerancia',
    ler: (c) => c.tempo as unknown as Record<string, number>,
  },
  {
    nome: 'Tempo a partir do qual o degrau abre (min)',
    chave: 'aberturaAPartirDe',
    ler: (c) => c.tempo as unknown as Record<string, number>,
  },
  {
    nome: 'Penalidade máxima por sobrar tempo',
    chave: 'penalidadeMaxima',
    ler: (c) => c.tempo as unknown as Record<string, number>,
  },
  {
    nome: 'Bônus da próxima aula da trilha',
    chave: 'bonusTrilha',
    ler: (c) => c.aprender as unknown as Record<string, number>,
  },
  {
    nome: 'Sinais concordantes para exibir a leitura ayurvédica',
    chave: 'sinaisParaConfiar',
    ler: (c) => c.ayurveda as unknown as Record<string, number>,
  },
  {
    nome: 'Meta semanal de quem não declarou frequência',
    chave: 'sessoesPadrao',
    ler: (c) => c.jornada as unknown as Record<string, number>,
  },
  {
    nome: 'Dias até rever o objetivo estratégico',
    chave: 'janelaDeRevisaoDias',
    ler: (c) => c.jornada as unknown as Record<string, number>,
  },
];

type ChaveDeGrupo = (typeof GRUPOS_DE_PESO)[number]['chave'];

/**
 * O objeto de pesos do grupo, como dicionário.
 *
 * Os dois grupos têm chaves diferentes, e um tipo união não se indexa por
 * nome. Como a tela só lê e escreve números, `Record<string, number>` é a
 * forma honesta aqui — quem garante as chaves é o `GRUPOS_DE_PESO`.
 */
function pesosDe(grupo: ChaveDeGrupo): Record<string, number> {
  const atual = config.value;
  if (!atual) return {};

  const pesos: PesosDoRanking | PesosDaCozinha =
    grupo === 'pesos' ? atual.pesos : atual.cozinha.pesos;
  return pesos as unknown as Record<string, number>;
}

function outrosDe(ler: (c: ConfigDoMotor) => Record<string, number>): Record<string, number> {
  return config.value ? ler(config.value) : {};
}

function definirPeso(grupo: ChaveDeGrupo, campo: string, valor: string): void {
  pesosDe(grupo)[campo] = Number(valor) || 0;
}

function definirOutro(
  ler: (c: ConfigDoMotor) => Record<string, number>,
  campo: string,
  valor: string,
): void {
  outrosDe(ler)[campo] = Number(valor) || 0;
}

function somaDe(grupo: ChaveDeGrupo): number {
  return somar(pesosDe(grupo));
}

const podeSalvar = computed(() => GRUPOS_DE_PESO.every((grupo) => somaDe(grupo.chave) === 100));

function quando(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

async function carregar(): Promise<void> {
  carregando.value = true;
  try {
    const [vigente, historico] = await Promise.all([configVigente(), listarVersoes()]);
    config.value = vigente.config;
    versao.value = vigente.versao;
    versoes.value = historico;
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível carregar';
  } finally {
    carregando.value = false;
  }
}

async function salvar(): Promise<void> {
  erro.value = '';
  recado.value = '';

  // A API recusa de qualquer jeito. A guarda aqui é para a pessoa ver a soma
  // errada antes de tentar, e não num erro 400 depois de mexer em dez campos.
  if (!podeSalvar.value || !config.value) {
    erro.value = 'Os dois grupos de pesos precisam somar 100.';
    return;
  }

  salvando.value = true;
  try {
    // Só as chaves editáveis: a API devolve o Json inteiro e recusa receber de
    // volta as regras SEG-* e EST-*. Quem numera a versão nova é ela também.
    const nova = await salvarConfig(corpoEditavel(config.value));
    recado.value = `Salvo como ${nova.versao}. As recomendações a partir de agora usam esta versão.`;
    await carregar();
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}

async function voltar(): Promise<void> {
  const alvo = revertendo.value;
  revertendo.value = '';
  erro.value = '';

  try {
    const nova = await reverterPara(alvo);
    recado.value = `Voltamos ao conteúdo da ${alvo}, gravado como ${nova.versao}.`;
    await carregar();
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível voltar';
  }
}

onMounted(carregar);
</script>

<style scoped>
.versao {
  margin: 0 0 18px;
  font-size: 0.85rem;
  color: var(--life-texto-suave);
}

.peso {
  margin-bottom: 2px;
}

.soma-certa {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: var(--life-verde-texto);
}

.recado {
  margin: 10px 0;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}

.aviso {
  margin: 8px 0 0;
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.rodape {
  margin-bottom: 24px;
}

.linha-versao {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--life-borda);
}

.linha-versao strong {
  display: block;
  font-size: 0.9rem;
  color: var(--life-texto);
}

.detalhe {
  font-size: 0.76rem;
  color: var(--life-texto-suave);
}

.confirmacao {
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid var(--life-atencao-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-atencao-fundo);
}

.confirmacao p {
  margin: 0 0 10px;
  font-size: 0.85rem;
  color: var(--life-texto);
}
</style>
