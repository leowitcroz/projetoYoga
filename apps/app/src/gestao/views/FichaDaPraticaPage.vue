<template>
  <MolduraDaGestao :titulo="ehNova ? 'Nova prática' : 'Prática'" voltar-para="/gestao/praticas">
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>

    <div v-else-if="semAcesso" class="gestao-vazio" data-sem-acesso>
      Esta prática não é sua. Cada professor abre e edita só o que escreveu; quem publica para todo
      mundo é o master.
    </div>

    <template v-else>
      <p v-if="status !== 'RASCUNHO' || comentario" class="situacao">
        {{ NOME_DO_STATUS[status] }}
        <span v-if="comentario" class="devolucao">{{ comentario }}</span>
      </p>

      <SecaoDoFormulario titulo="A prática" ajuda="O que o aluno lê antes de começar.">
        <CampoDeTexto
          v-model="ficha.titulo"
          data-campo="titulo"
          rotulo="Título"
          obrigatorio
          :erro="erroDoTitulo"
        />

        <div class="gestao-campo-grupo">
          <label class="gestao-rotulo" for="modalidade">Modalidade</label>
          <select id="modalidade" v-model="ficha.modalidade" class="gestao-campo">
            <option v-for="opcao in MODALIDADES" :key="opcao.valor" :value="opcao.valor">
              {{ opcao.nome }}
            </option>
          </select>
        </div>

        <div class="gestao-campo-grupo">
          <label class="gestao-rotulo" for="area">Área da biblioteca</label>
          <select id="area" v-model="ficha.area" class="gestao-campo">
            <option v-for="opcao in AREAS" :key="opcao.valor" :value="opcao.valor">
              {{ opcao.nome }}
            </option>
          </select>
        </div>

        <CampoDeTexto
          v-model="duracaoTexto"
          data-campo="duracao"
          rotulo="Duração em minutos"
          obrigatorio
          :erro="erroDaDuracao"
        />

        <div class="gestao-campo-grupo">
          <label class="gestao-rotulo" for="nivel">Nível técnico</label>
          <select id="nivel" v-model.number="ficha.nivelTecnico" class="gestao-campo">
            <option v-for="nivel in [1, 2, 3, 4, 5]" :key="nivel" :value="nivel">
              {{ nivel }}
            </option>
          </select>
        </div>

        <div class="gestao-campo-grupo">
          <label class="gestao-rotulo" for="demanda">Demanda física</label>
          <select id="demanda" v-model.number="ficha.demandaFisica" class="gestao-campo">
            <option v-for="nivel in [1, 2, 3, 4, 5]" :key="nivel" :value="nivel">
              {{ nivel }}
            </option>
          </select>
        </div>

        <CampoDeTexto v-model="professor" data-campo="professor" rotulo="Professor" />
        <CampoDeTexto v-model="capaUrl" data-campo="capa" rotulo="Link da capa" />
        <CampoDeTexto v-model="videoUrl" data-campo="video" rotulo="Link do vídeo" />

        <div class="gestao-campo-grupo">
          <label class="gestao-rotulo" for="trilha">Trilha</label>
          <select id="trilha" v-model="trilhaId" class="gestao-campo">
            <option value="">Nenhuma: vale sozinha</option>
            <option v-for="trilha in trilhas" :key="trilha.id" :value="trilha.id">
              {{ trilha.nome }}
            </option>
          </select>
        </div>
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Segurança"
        ajuda="O que o motor usa para não oferecer a prática a quem ela pode machucar. Uma carga não declarada chega a quem não deveria recebê-la."
      >
        <p v-if="erroDaSeguranca" class="gestao-erro" role="alert" data-erro-seguranca>
          {{ erroDaSeguranca }}
        </p>

        <div
          v-for="marca in MARCAS"
          :key="marca.chave"
          class="marca"
          :data-marca="marca.chave"
          :data-marca-sem-resposta="respostas[marca.chave] === undefined ? '' : undefined"
        >
          <span class="gestao-rotulo">{{ marca.pergunta }}</span>
          <p class="porque">{{ marca.porque }}</p>
          <div class="sim-nao">
            <button
              type="button"
              class="opcao"
              :class="{ escolhido: respostas[marca.chave] === true }"
              :aria-pressed="respostas[marca.chave] === true"
              data-marca-sim
              @click="respostas[marca.chave] = true"
            >
              Sim
            </button>
            <button
              type="button"
              class="opcao"
              :class="{ escolhido: respostas[marca.chave] === false }"
              :aria-pressed="respostas[marca.chave] === false"
              data-marca-nao
              @click="respostas[marca.chave] = false"
            >
              Não
            </button>
          </div>
        </div>

        <div
          class="marca"
          data-marca="demandaAlta"
          :data-marca-sem-resposta="respostas.demandaAlta === undefined ? '' : undefined"
        >
          <p class="porque">
            Em nível 2 o SEG-010 já segura a prática para quem fez cirurgia recente, e em 3 o
            SEG-007 baixa a prioridade dela para quem tem pressão alta. Por isso aqui não é sim ou
            não.
          </p>
          <EscalaDeNiveis
            :model-value="respostas.demandaAlta ?? -1"
            rotulo="Demanda cardiovascular"
            @update:model-value="respostas.demandaAlta = $event"
          />
        </div>

        <EscalaDeNiveis
          v-for="carga in CARGAS"
          :key="carga.valor"
          v-model="ficha.seguranca[carga.valor]"
          :data-carga="carga.valor"
          :rotulo="carga.nome"
        />

        <label class="opcional">
          <input v-model="ficha.seguranca.temVersaoAdaptada" type="checkbox" />
          <span>Existe uma versão adaptada já aprovada</span>
        </label>

        <label class="opcional">
          <input
            type="checkbox"
            data-para-gestantes
            :checked="ficha.seguranca.publicoEspecifico === 'gestacao'"
            @change="alternarAulaParaGestantes"
          />
          <span>É uma aula <em>para</em> gestantes</span>
        </label>
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Para que serve"
        ajuda="Quanto esta prática entrega de cada objetivo. É o que faz ela aparecer para quem pediu aquilo."
      >
        <EscalaDeNiveis
          v-for="objetivo in OBJETIVOS"
          :key="objetivo.valor"
          :model-value="ficha.objetivos[objetivo.valor] ?? 0"
          :data-objetivo="objetivo.valor"
          :rotulo="objetivo.nome"
          :rotulos="QUANTO"
          @update:model-value="definirObjetivo(objetivo.valor, $event)"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario titulo="Como ela é" ajuda="O que o motor cruza com o estado do dia.">
        <EscalaDeNiveis
          v-for="dimensao in DIMENSOES"
          :key="dimensao.valor"
          v-model="ficha.caracteristicas[dimensao.valor]"
          :data-dimensao="dimensao.valor"
          :rotulo="dimensao.nome"
          :rotulos="QUANTO"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario titulo="Ayurveda" ajuda="Para qual dosha esta prática puxa.">
        <!-- Ayurveda é `@Max(3)`, como as cargas: aqui vale a escala de quatro. -->
        <EscalaDeNiveis
          v-for="dosha in DOSHAS"
          :key="dosha.valor"
          :model-value="ficha.ayurveda?.[dosha.valor] ?? 0"
          :data-dosha="dosha.valor"
          :rotulo="dosha.nome"
          :rotulos="QUANTO_ATE_TRES"
          @update:model-value="definirAyurveda(dosha.valor, $event)"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Estrutura"
        ajuda="O aluno vê esta divisão antes de começar. Os minutos precisam somar a duração: se não baterem, a tela passa a mentir sobre a aula. Pode deixar vazio enquanto não souber."
      >
        <p v-if="erroDosBlocos" class="gestao-erro" role="alert" data-erro-blocos>
          {{ erroDosBlocos }}
        </p>

        <div v-for="(bloco, indice) in estrutura" :key="indice" class="bloco" :data-bloco="indice">
          <div class="gestao-campo-grupo">
            <label class="gestao-rotulo" :for="`bloco-${indice}`">Bloco</label>
            <select :id="`bloco-${indice}`" v-model="bloco.tipo" class="gestao-campo">
              <option v-for="opcao in BLOCOS_DA_PRATICA" :key="opcao.valor" :value="opcao.valor">
                {{ opcao.nome }}
              </option>
            </select>
          </div>

          <CampoDeTexto
            :model-value="String(bloco.minutos)"
            data-minutos
            rotulo="Minutos"
            @update:model-value="bloco.minutos = Number($event) || 0"
          />

          <ion-button size="small" fill="clear" @click="estrutura.splice(indice, 1)">
            Tirar este bloco
          </ion-button>
        </div>

        <p class="soma">Somam {{ somaDosBlocos }} de {{ ficha.duracaoMin }} min.</p>

        <ion-button size="small" fill="outline" data-novo-bloco @click="acrescentarBloco">
          Acrescentar bloco
        </ion-button>
      </SecaoDoFormulario>

      <p v-if="erro" class="gestao-erro" role="alert">{{ erro }}</p>
      <p v-if="recado" class="recado">{{ recado }}</p>

      <div class="rodape">
        <ion-button expand="block" data-salvar :disabled="salvando" @click="salvar">
          {{ ehNova ? 'Criar como rascunho' : 'Salvar alterações' }}
        </ion-button>
        <ion-button
          v-if="!ehNova && podeEnviar"
          expand="block"
          fill="outline"
          data-enviar
          :disabled="salvando"
          @click="mandarParaRevisao"
        >
          Enviar para revisão
        </ion-button>
      </div>
    </template>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import CampoDeTexto from '../componentes/CampoDeTexto.vue';
import EscalaDeNiveis from '../componentes/EscalaDeNiveis.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import SecaoDoFormulario from '../componentes/SecaoDoFormulario.vue';
import {
  atualizarConteudo,
  BLOCOS_DA_PRATICA,
  buscarConteudo,
  criarConteudo,
  enviarParaRevisao,
  fichaEmBranco,
  NOME_DO_STATUS,
  type BlocoDaPratica,
  type FichaDaPratica,
  type StatusDoConteudo,
} from '../servicos/conteudos';
import { listarTrilhas, type TrilhaNaLista } from '../servicos/trilhas';
import { ErroDaApi } from '@/servicos/api';

/**
 * A ficha da prática no celular (F6.5.8).
 *
 * Duas diferenças de fundo em relação ao painel, e as duas são de segurança:
 *
 * **ADM-03 — as marcas sensíveis nascem sem resposta.** No painel eram caixas
 * desmarcadas, e uma invertida que ninguém lembrou de marcar virava prática
 * sem invertida. O SEG-001 depende dessa marca para não oferecê-la a quem tem
 * pressão alta: o padrão silencioso era o próprio risco. Aqui a pergunta
 * existe, começa em branco, e salvar exige respondê-la.
 *
 * **ADM-02 — a soma dos blocos é conferida antes de enviar.** A API recusa de
 * todo jeito; conferir aqui poupa a professora de perder a ficha inteira numa
 * conexão de celular para descobrir que faltavam cinco minutos.
 */
const rota = useRoute();
const router = useRouter();

const ehNova = computed(() => rota.params.id === undefined);
const ficha = ref<FichaDaPratica>(fichaEmBranco());
const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref('');
const estrutura = ref<BlocoDaPratica[]>([]);
const trilhas = ref<TrilhaNaLista[]>([]);

const carregando = ref(false);
const salvando = ref(false);
const semAcesso = ref(false);
const erro = ref('');
const recado = ref('');

const erroDoTitulo = ref('');
const erroDaDuracao = ref('');
const erroDaSeguranca = ref('');
const erroDosBlocos = ref('');

/**
 * Aprovado e sem edição pendente não tem o que revisar, e a API recusa: mexer
 * na linha publicada tiraria do ar o que o app mostra agora.
 */
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

const MODALIDADES = [
  { valor: 'hatha', nome: 'Hatha' },
  { valor: 'vinyasa', nome: 'Vinyasa' },
  { valor: 'ashtanga', nome: 'Ashtanga' },
  { valor: 'restaurativo', nome: 'Restaurativo' },
  { valor: 'yin', nome: 'Yin Yoga' },
  { valor: 'nidra', nome: 'Yoga Nidra' },
  { valor: 'pranayama', nome: 'Pranáyama' },
  { valor: 'meditacao', nome: 'Meditação' },
  { valor: 'mobilidade', nome: 'Mobilidade' },
];

const AREAS = [
  { valor: 'asanas', nome: 'Āsanas' },
  { valor: 'pranayama', nome: 'Pranáyama' },
  { valor: 'meditacao', nome: 'Meditação' },
  { valor: 'nidra', nome: 'Yoga Nidra' },
  { valor: 'relaxamento', nome: 'Relaxamento' },
  { valor: 'kriyas', nome: 'Kriyās' },
  { valor: 'filosofia', nome: 'Filosofia' },
  { valor: 'ayurveda', nome: 'Ayurveda' },
];

const OBJETIVOS = [
  { valor: 'mobilidade', nome: 'Mobilidade' },
  { valor: 'flexibilidade', nome: 'Flexibilidade' },
  { valor: 'forca', nome: 'Força' },
  { valor: 'estresse', nome: 'Reduzir estresse' },
  { valor: 'sono', nome: 'Dormir melhor' },
  { valor: 'respiracao', nome: 'Respiração' },
  { valor: 'meditacao', nome: 'Meditação' },
  { valor: 'disposicao', nome: 'Disposição' },
  { valor: 'ayurveda', nome: 'Ayurveda' },
  { valor: 'filosofia', nome: 'Filosofia' },
  { valor: 'pratica', nome: 'Aprofundar a prática' },
  { valor: 'formacao', nome: 'Formação' },
];

type Dimensao = keyof FichaDaPratica['caracteristicas'];
const DIMENSOES: { valor: Dimensao; nome: string }[] = [
  { valor: 'intensidade', nome: 'Intensidade' },
  { valor: 'mobilidade', nome: 'Mobilidade' },
  { valor: 'respiracaoCalma', nome: 'Respiração calma' },
  { valor: 'yogaNidra', nome: 'Yoga Nidra' },
  { valor: 'relaxamento', nome: 'Relaxamento' },
  { valor: 'ativacao', nome: 'Ativação' },
];

/**
 * As nove cargas, menos a cardiovascular: ela é uma das quatro que o ADM-03
 * manda marcar, e por isso sobe para a lista de perguntas obrigatórias.
 */
type Carga =
  | 'cargaCervical'
  | 'cargaJoelho'
  | 'cargaLombar'
  | 'cargaOmbros'
  | 'cargaPunhos'
  | 'cargaQuadril'
  | 'riscoQueda'
  | 'mudancaRapidaPosicao';

const CARGAS: { valor: Carga; nome: string }[] = [
  { valor: 'cargaCervical', nome: 'Carga no pescoço' },
  { valor: 'cargaJoelho', nome: 'Carga nos joelhos' },
  { valor: 'cargaLombar', nome: 'Carga na lombar' },
  { valor: 'cargaOmbros', nome: 'Carga nos ombros' },
  { valor: 'cargaPunhos', nome: 'Carga nos punhos' },
  { valor: 'cargaQuadril', nome: 'Carga no quadril' },
  { valor: 'riscoQueda', nome: 'Risco de queda' },
  { valor: 'mudancaRapidaPosicao', nome: 'Mudanças rápidas de posição' },
];

/** Os quatro níveis do ayurveda (0 a 3), que é `@Max(3)` na API. */
const QUANTO_ATE_TRES = ['Nada', 'Pouco', 'Médio', 'Muito'];

const DOSHAS = [
  { valor: 'vata', nome: 'Vata' },
  { valor: 'pitta', nome: 'Pitta' },
  { valor: 'kapha', nome: 'Kapha' },
];

/**
 * Os seis níveis de objetivo e de característica (0 a 5).
 *
 * Não são quatro: o `CaracteristicasDto` aceita `@Max(5)` e o motor conta com
 * esse teto. Com quatro paradas, o máximo da tela valia 3 de 5 — a prática
 * perfeita para o dia marcava 60% do que vale (`score.ts` divide por 5), e
 * nenhuma prática nova chegava ao `DOMINANTE_A_PARTIR_DE = 4` do aprendizado.
 */
const QUANTO = ['Nada', 'Quase nada', 'Pouco', 'Médio', 'Bastante', 'Muito'];

/** As três perguntas de sim ou não que o ADM-03 exige. */
const MARCAS = [
  {
    chave: 'invertida',
    pergunta: 'Tem posturas invertidas?',
    porque: 'O SEG-001 não oferece invertida a quem tem pressão alta nem a quem está grávida.',
  },
  {
    chave: 'retencaoRespiratoria',
    pergunta: 'Tem retenção da respiração?',
    porque: 'O SEG-006 segura retenção para condição cardiovascular e para gestação.',
  },
  {
    chave: 'gestacao',
    pergunta: 'Foi revisada para gestação?',
    porque: 'O SEG-008 só oferece a quem está grávida o que foi revisado para isso.',
  },
] as const;

type ChaveDaMarca = (typeof MARCAS)[number]['chave'];

const respostas = reactive<Record<ChaveDaMarca, boolean | undefined> & { demandaAlta?: number }>({
  invertida: undefined,
  retencaoRespiratoria: undefined,
  gestacao: undefined,
  demandaAlta: undefined,
});

const semResposta = computed(() => {
  const faltando = MARCAS.filter((marca) => respostas[marca.chave] === undefined).length;
  return faltando + (respostas.demandaAlta === undefined ? 1 : 0);
});

const somaDosBlocos = computed(() =>
  estrutura.value.reduce((total, parte) => total + (parte.minutos || 0), 0),
);

/** Os campos que a API prefere ausentes a vazios ficam como texto na tela. */
const professor = ref('');
const capaUrl = ref('');
const videoUrl = ref('');
const trilhaId = ref('');

const duracaoTexto = computed({
  get: () => (ficha.value.duracaoMin ? String(ficha.value.duracaoMin) : ''),
  set: (valor: string) => {
    ficha.value.duracaoMin = Number(valor) || 0;
  },
});

function definirObjetivo(nome: string, nivel: number): void {
  ficha.value.objetivos = { ...ficha.value.objetivos, [nome]: nivel };
}

function definirAyurveda(nome: string, nivel: number): void {
  ficha.value.ayurveda = { ...ficha.value.ayurveda, [nome]: nivel };
}

function alternarAulaParaGestantes(evento: Event): void {
  const marcado = (evento.target as HTMLInputElement).checked;
  ficha.value.seguranca.publicoEspecifico = marcado ? 'gestacao' : undefined;
  // Uma aula para gestantes é, por definição, revisada para gestação.
  if (marcado) respostas.gestacao = true;
}

function acrescentarBloco(): void {
  const usados = new Set(estrutura.value.map((parte) => parte.tipo));
  const livre = BLOCOS_DA_PRATICA.find((opcao) => !usados.has(opcao.valor));
  estrutura.value.push({ tipo: livre?.valor ?? 'asanas', minutos: 0 });
}

onMounted(async () => {
  try {
    trilhas.value = await listarTrilhas();
  } catch {
    // A lista de trilhas é conveniência: sem ela a ficha ainda se preenche.
    trilhas.value = [];
  }

  if (ehNova.value) return;

  carregando.value = true;
  try {
    const dados = await buscarConteudo(String(rota.params.id));
    aplicar(dados);
  } catch (problema) {
    if (problema instanceof ErroDaApi && (problema.status === 403 || problema.status === 404)) {
      semAcesso.value = true;
    } else {
      erro.value =
        problema instanceof Error ? problema.message : 'Não foi possível abrir a prática';
    }
  } finally {
    carregando.value = false;
  }
});

function aplicar(dados: Record<string, unknown>): void {
  const branco = fichaEmBranco();
  const seguranca = (dados.seguranca as Record<string, unknown>) ?? {};

  status.value = (dados.status as StatusDoConteudo) ?? 'RASCUNHO';
  comentario.value = (dados.comentarioRevisao as string) ?? '';
  professor.value = (dados.professor as string) ?? '';
  capaUrl.value = (dados.capaUrl as string) ?? '';
  // O banco guarda provedor + id; a tela mostra o link que o professor cola.
  videoUrl.value = dados.videoId ? `https://youtu.be/${String(dados.videoId)}` : '';
  trilhaId.value = (dados.trilhaId as string) ?? '';

  ficha.value = {
    ...branco,
    titulo: (dados.titulo as string) ?? '',
    modalidade: (dados.modalidade as string) ?? branco.modalidade,
    area: (dados.area as string) ?? branco.area,
    duracaoMin: (dados.duracaoMin as number) ?? 0,
    nivelTecnico: (dados.nivelTecnico as number) ?? 1,
    demandaFisica: (dados.demandaFisica as number) ?? 2,
    objetivos: (dados.objetivos as Record<string, number>) ?? {},
    caracteristicas: { ...branco.caracteristicas, ...(dados.caracteristicas as object) },
    seguranca: { ...branco.seguranca, ...seguranca },
    ayurveda: (dados.ayurveda as Record<string, number>) ?? {},
  };
  estrutura.value = (dados.estrutura as BlocoDaPratica[]) ?? [];

  // O que já foi gravado conta como respondido: a professora não precisa
  // responder de novo o que ela mesma marcou antes.
  respostas.invertida = Boolean(seguranca.invertida);
  respostas.retencaoRespiratoria = Boolean(seguranca.retencaoRespiratoria);
  respostas.gestacao = Boolean(seguranca.revisadoParaGestacao);
  respostas.demandaAlta = Number(seguranca.demandaCardiovascular ?? 0);
}

/** Campos vazios não devem virar texto vazio no banco. */
function paraEnvio(): FichaDaPratica {
  const copia: FichaDaPratica = JSON.parse(JSON.stringify(ficha.value));

  copia.seguranca.invertida = respostas.invertida ?? false;
  copia.seguranca.retencaoRespiratoria = respostas.retencaoRespiratoria ?? false;
  copia.seguranca.revisadoParaGestacao = respostas.gestacao ?? false;
  copia.seguranca.demandaCardiovascular = respostas.demandaAlta ?? 0;

  // Ausente e vazio não são a mesma coisa para a API: o DTO exige 2 letras
  // quando o campo vem, então mandar "" recusa a prática inteira por um campo
  // que a pessoa nem preencheu. A ficha em branco traz `professor: ''`, por
  // isso não basta só atribuir quando há valor: é preciso tirar quando não há.
  for (const [campo, valor] of [
    ['professor', professor.value],
    ['capaUrl', capaUrl.value],
    ['videoUrl', videoUrl.value],
    ['trilhaId', trilhaId.value],
  ] as const) {
    if (valor.trim()) copia[campo] = valor.trim();
    else delete copia[campo];
  }

  // Lista vazia e campo ausente são a mesma coisa aqui: prática sem estrutura
  // descrita. Mandar [] faria a API gravar um array vazio sem motivo.
  if (estrutura.value.length > 0) copia.estrutura = [...estrutura.value];
  else delete copia.estrutura;

  return copia;
}

function conferir(): boolean {
  erroDoTitulo.value = ficha.value.titulo.trim() === '' ? 'A prática precisa de um título.' : '';
  erroDaDuracao.value = ficha.value.duracaoMin > 0 ? '' : 'Diga quantos minutos ela dura.';

  erroDaSeguranca.value =
    semResposta.value > 0
      ? `Faltam ${semResposta.value} ${semResposta.value === 1 ? 'resposta' : 'respostas'} de segurança. Deixar em branco não é dizer "não": é o motor achando que ninguém conferiu.`
      : '';

  // ADM-02: a soma tem de bater, e cada bloco aparece uma vez só.
  erroDosBlocos.value = '';
  if (estrutura.value.length > 0) {
    const repetido = estrutura.value.some(
      (bloco, indice) => estrutura.value.findIndex((item) => item.tipo === bloco.tipo) !== indice,
    );
    if (repetido) {
      erroDosBlocos.value = 'Cada bloco aparece uma vez só. Some os minutos num bloco único.';
    } else if (somaDosBlocos.value !== ficha.value.duracaoMin) {
      erroDosBlocos.value = `Os blocos somam ${somaDosBlocos.value} de ${ficha.value.duracaoMin} min. Ajuste os blocos ou a duração.`;
    }
  }

  return (
    erroDoTitulo.value === '' &&
    erroDaDuracao.value === '' &&
    erroDaSeguranca.value === '' &&
    erroDosBlocos.value === ''
  );
}

async function salvar(): Promise<void> {
  if (!conferir()) return;

  salvando.value = true;
  erro.value = '';
  recado.value = '';
  try {
    if (ehNova.value) {
      const criado = await criarConteudo(paraEnvio());
      recado.value = 'Prática criada como rascunho.';
      await router.replace(`/gestao/praticas/${criado.id}`);
    } else {
      await atualizarConteudo(String(rota.params.id), paraEnvio());
      recado.value = 'Alterações salvas.';
    }
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}

async function mandarParaRevisao(): Promise<void> {
  if (!conferir()) return;

  salvando.value = true;
  erro.value = '';
  try {
    await atualizarConteudo(String(rota.params.id), paraEnvio());
    await enviarParaRevisao(String(rota.params.id));
    status.value = 'EM_REVISAO';
    comentario.value = '';
    recado.value = 'Enviada para revisão do professor master.';
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível enviar';
  } finally {
    salvando.value = false;
  }
}
</script>

<style scoped>
.gestao-campo-grupo {
  margin-bottom: 12px;
}

.situacao {
  margin: 0 0 16px;
  font-size: 0.85rem;
  color: var(--life-texto-suave);
}

.devolucao {
  display: block;
  margin-top: 4px;
  color: var(--life-texto);
}

.marca {
  margin-bottom: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--life-borda);
}

.porque {
  margin: 2px 0 8px;
  font-size: 0.78rem;
  color: var(--life-texto-suave);
}

.sim-nao {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}

.opcao {
  padding: 10px 2px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-superficie);
  color: var(--life-texto-suave);
  font-size: 0.85rem;
  cursor: pointer;
}

.opcao.escolhido {
  border-color: var(--life-verde);
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
  font-weight: 600;
}

.opcional {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
  font-size: 0.85rem;
  color: var(--life-texto);
}

.bloco {
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
}

.soma {
  margin: 4px 0 10px;
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}

.rodape {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 20px;
}

.recado {
  margin: 0;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}
</style>
