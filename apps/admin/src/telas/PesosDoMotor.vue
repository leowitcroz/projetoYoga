<template>
  <section>
    <header class="topo">
      <div>
        <h1 class="titulo">Pesos do motor</h1>
        <p class="subtitulo">
          O que decide a prática e a receita do dia. Cada alteração vira uma versão nova: nada é
          reescrito, e dá para voltar atrás.
        </p>
      </div>
      <span v-if="versao" class="versao">Valendo agora: {{ versao }}</span>
    </header>

    <p v-if="carregando" class="recado">Carregando...</p>

    <form v-else class="formulario" @submit.prevent="salvar">
      <fieldset v-for="grupo in GRUPOS_DE_PESO" :key="grupo.chave" class="bloco">
        <legend>{{ grupo.titulo }}</legend>
        <p class="ajuda">{{ grupo.ajuda }}</p>

        <div class="pesos">
          <label v-for="campo in grupo.campos" :key="campo.chave" class="peso">
            <span>{{ campo.nome }}</span>
            <input
              v-model.number="pesosDe(grupo.chave)[campo.chave]"
              :name="`${grupo.chave}-${campo.chave}`"
              type="number"
              min="0"
              max="100"
              step="1"
            />
          </label>
        </div>

        <p class="soma" :class="{ errada: somaDe(grupo.chave) !== 100 }">
          Soma:
          <strong :data-soma="grupo.chave" :data-soma-pesos="grupo.chave === 'pesos' ? '' : null">
            {{ somaDe(grupo.chave) }}
          </strong>
          <template v-if="somaDe(grupo.chave) !== 100"> — precisa ser 100 para salvar.</template>
        </p>
      </fieldset>

      <fieldset class="bloco">
        <legend>Outros parâmetros</legend>
        <p class="ajuda">
          Estes não precisam somar nada. As regras de segurança (SEG-*) e de estado (EST-*) vêm da
          Matriz Técnica e não se editam por aqui.
        </p>

        <div class="pesos">
          <label v-for="campo in OUTROS" :key="campo.nome" class="peso largo">
            <span>{{ campo.nome }}</span>
            <input
              v-model.number="outrosDe(campo.ler)[campo.chave]"
              :name="campo.chave"
              type="number"
              :min="campo.min"
              :max="campo.max"
              :step="campo.passo ?? 1"
            />
          </label>
        </div>
      </fieldset>

      <p v-if="erro" class="erro">{{ erro }}</p>
      <p v-if="recado" class="sucesso">{{ recado }}</p>

      <div class="rodape">
        <button type="submit" class="botao" :disabled="!podeSalvar || salvando">
          {{ salvando ? 'Salvando...' : 'Salvar como nova versão' }}
        </button>
        <span v-if="!podeSalvar" class="aviso">Os dois grupos precisam somar 100.</span>
      </div>
    </form>

    <section v-if="!carregando" class="historico">
      <h2 class="subtitulo-forte">Histórico</h2>
      <p class="ajuda">
        Voltar a uma versão não apaga as seguintes: cria uma nova com o conteúdo daquela.
      </p>

      <table class="tabela">
        <thead>
          <tr>
            <th>Versão</th>
            <th>Quando</th>
            <th>Quem</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="linha in versoes" :key="linha.versao">
            <td>
              <strong>{{ linha.versao }}</strong>
              <span v-if="linha.vigente" data-vigente class="marca">Valendo agora</span>
              <span v-if="linha.baseadaEm" class="detalhe">veio da {{ linha.baseadaEm }}</span>
            </td>
            <td>{{ quando(linha.criadoEm) }}</td>
            <td>{{ linha.autor?.nome ?? 'Instalação' }}</td>
            <td class="acoes">
              <button
                v-if="!linha.vigente"
                type="button"
                class="botao secundario"
                :data-reverter="linha.versao"
                @click="voltar(linha.versao)"
              >
                Voltar para esta
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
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
} from '../servicos/motor.js';

const config = ref<ConfigDoMotor | null>(null);
const versao = ref('');
const versoes = ref<VersaoDoMotor[]>([]);
const carregando = ref(true);
const salvando = ref(false);
const erro = ref('');
const recado = ref('');

/** Os parâmetros que não somam 100. Ficam numa lista para a tela não repetir. */
const OUTROS = [
  {
    nome: 'Bônus de continuidade na trilha',
    chave: 'continuidade' as const,
    ler: (c: ConfigDoMotor) => c.modificadores,
    min: -100,
    max: 100,
  },
  {
    nome: 'Penalidade: repetiu ontem',
    chave: 'repeticaoOntem' as const,
    ler: (c: ConfigDoMotor) => c.modificadores,
    min: -100,
    max: 100,
  },
  {
    nome: 'Penalidade: repetiu em três dias',
    chave: 'repeticaoTresDias' as const,
    ler: (c: ConfigDoMotor) => c.modificadores,
    min: -100,
    max: 100,
  },
  {
    nome: 'Fatia de descoberta (0 a 1)',
    chave: 'fatiaDeDescoberta' as const,
    ler: (c: ConfigDoMotor) => c.modificadores,
    min: 0,
    max: 1,
    passo: 0.05,
  },
  {
    nome: 'Tolerância de tempo (min)',
    chave: 'tolerancia' as const,
    ler: (c: ConfigDoMotor) => c.tempo,
    min: 0,
    max: 60,
  },
  {
    nome: 'Tempo a partir do qual o degrau abre (min)',
    chave: 'aberturaAPartirDe' as const,
    ler: (c: ConfigDoMotor) => c.tempo,
    min: 5,
    max: 180,
  },
  {
    nome: 'Penalidade máxima por sobrar tempo',
    chave: 'penalidadeMaxima' as const,
    ler: (c: ConfigDoMotor) => c.tempo,
    min: 0,
    max: 100,
  },
  {
    nome: 'Bônus da próxima aula da trilha',
    chave: 'bonusTrilha' as const,
    ler: (c: ConfigDoMotor) => c.aprender,
    min: 0,
    max: 100,
  },
  {
    nome: 'Sinais concordantes para exibir a leitura ayurvédica',
    chave: 'sinaisParaConfiar' as const,
    ler: (c: ConfigDoMotor) => c.ayurveda,
    min: 1,
    max: 5,
  },
  {
    nome: 'Meta semanal de quem não declarou frequência',
    chave: 'sessoesPadrao' as const,
    ler: (c: ConfigDoMotor) => c.jornada,
    min: 1,
    max: 14,
  },
  {
    nome: 'Dias até rever o objetivo estratégico',
    chave: 'janelaDeRevisaoDias' as const,
    ler: (c: ConfigDoMotor) => c.jornada,
    min: 1,
    max: 365,
  },
] as unknown as {
  nome: string;
  chave: string;
  ler: (c: ConfigDoMotor) => Record<string, number>;
  min: number;
  max: number;
  passo?: number;
}[];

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

/** Idem para os parâmetros soltos, que vivem em seções diferentes. */
function outrosDe(ler: (c: ConfigDoMotor) => Record<string, number>): Record<string, number> {
  return config.value ? ler(config.value) : {};
}

function somaDe(grupo: ChaveDeGrupo): number {
  return somar(pesosDe(grupo));
}

const podeSalvar = computed(() => GRUPOS_DE_PESO.every((grupo) => somaDe(grupo.chave) === 100));

function quando(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

async function carregar() {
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

async function salvar() {
  erro.value = '';
  recado.value = '';

  // A API recusa de qualquer jeito. O botão desabilitado e esta guarda são
  // para a pessoa ver a soma errada antes de tentar, e não num erro 400.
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

async function voltar(alvo: string) {
  if (!window.confirm(`Voltar para a ${alvo}? Isso cria uma versão nova com o conteúdo dela.`)) {
    return;
  }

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
.topo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.titulo {
  margin: 0 0 4px;
  font-size: 1.5rem;
  color: var(--azul-profundo);
}

.subtitulo {
  margin: 0;
  max-width: 40rem;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--texto-suave);
}

.subtitulo-forte {
  margin: 0 0 4px;
  font-size: 1.1rem;
  color: var(--azul-profundo);
}

.versao {
  flex: none;
  padding: 4px 12px;
  background: #e6efea;
  color: var(--verde);
  border-radius: 999px;
  font-size: 0.8rem;
}

.formulario {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bloco {
  margin: 0;
  padding: 16px;
  background: #fff;
  border: 1px solid var(--borda);
  border-radius: 12px;
}

legend {
  padding: 0 6px;
  font-size: 0.82rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--texto-suave);
}

.ajuda {
  margin: 0 0 12px;
  max-width: 44rem;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--texto-suave);
}

.pesos {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.peso {
  flex: 0 0 150px;
}

.peso.largo {
  flex: 0 0 240px;
}

.peso span {
  display: block;
  margin-bottom: 4px;
  font-size: 0.8rem;
  color: var(--texto-medio);
}

input[type='number'] {
  width: 100%;
  padding: 9px 11px;
  font: inherit;
  color: var(--texto);
  background: #fff;
  border: 1px solid var(--borda-forte);
  border-radius: 8px;
}

.soma {
  margin: 14px 0 0;
  font-size: 0.88rem;
  color: var(--texto-medio);
}

.soma.errada {
  color: #a33;
}

.soma strong {
  font-size: 1rem;
}

.rodape {
  display: flex;
  align-items: center;
  gap: 12px;
}

.botao {
  padding: 10px 18px;
  background: var(--azul);
  color: #fff;
  font-size: 0.9rem;
  font-weight: 600;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.botao[disabled] {
  opacity: 0.5;
  cursor: default;
}

.botao.secundario {
  padding: 7px 12px;
  background: #fff;
  color: var(--texto-medio);
  font-size: 0.82rem;
  border: 1px solid var(--borda-forte);
}

.aviso {
  font-size: 0.82rem;
  color: #a33;
}

.erro {
  margin: 0;
  font-size: 0.88rem;
  color: #a33;
}

.sucesso {
  margin: 0;
  font-size: 0.88rem;
  color: var(--verde);
}

.historico {
  margin-top: 32px;
}

.tabela {
  width: 100%;
  margin-top: 12px;
  border-collapse: collapse;
  background: #fff;
  border: 1px solid var(--borda);
  border-radius: 12px;
  overflow: hidden;
}

th,
td {
  padding: 12px 14px;
  text-align: left;
  font-size: 0.88rem;
  border-bottom: 1px solid var(--borda);
}

th {
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
  background: #f7fafb;
}

tbody tr:last-child td {
  border-bottom: 0;
}

td strong {
  color: var(--texto);
}

.marca {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 10px;
  background: #e6efea;
  color: var(--verde);
  border-radius: 999px;
  font-size: 0.74rem;
}

.detalhe {
  display: block;
  margin-top: 2px;
  font-size: 0.78rem;
  color: var(--texto-suave);
}

.acoes {
  text-align: right;
}

.recado {
  padding: 32px;
  text-align: center;
  color: var(--texto-suave);
  background: #fff;
  border: 1px solid var(--borda);
  border-radius: 12px;
}
</style>
