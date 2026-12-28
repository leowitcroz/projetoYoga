<template>
  <MolduraDaGestao :titulo="ehNova ? 'Nova receita' : 'Receita'" voltar-para="/gestao/receitas">
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>

    <div v-else-if="semAcesso" class="gestao-vazio" data-sem-acesso>
      Esta receita não é sua. Cada pessoa abre e edita só o que escreveu; quem publica para todo
      mundo é o master.
    </div>

    <template v-else>
      <p v-if="!ehNova" class="situacao">
        {{ NOME_DO_STATUS[status] }}
        <span v-if="comentario" class="devolucao">{{ comentario }}</span>
      </p>

      <SecaoDoFormulario titulo="A receita" ajuda="O que o aluno vê no cartão da Cozinha.">
        <CampoDeTexto
          v-model="ficha.titulo"
          data-campo="titulo"
          rotulo="Título"
          obrigatorio
          :erro="erroDoTitulo"
        />

        <CampoDeTexto
          :model-value="ficha.subtitulo ?? ''"
          data-campo="subtitulo"
          rotulo="Subtítulo"
          @update:model-value="ficha.subtitulo = $event"
        />

        <div class="gestao-campo-grupo" data-campo="categoria">
          <label class="gestao-rotulo" for="categoria">
            Categoria <span class="obrigatorio" aria-hidden="true">*</span>
          </label>
          <select id="categoria" v-model="ficha.categoriaId" class="gestao-campo">
            <option value="">Escolha…</option>
            <option v-for="opcao in categorias" :key="opcao.id" :value="opcao.id">
              {{ opcao.nome }}
            </option>
          </select>
        </div>

        <CampoDeTexto
          v-model="tempoTexto"
          data-campo="tempo"
          rotulo="Tempo de preparo em minutos"
          obrigatorio
        />

        <div class="gestao-campo-grupo" data-campo="dificuldade">
          <label class="gestao-rotulo" for="dificuldade">Dificuldade</label>
          <select id="dificuldade" v-model="ficha.dificuldade" class="gestao-campo">
            <option v-for="opcao in DIFICULDADES" :key="opcao.valor" :value="opcao.valor">
              {{ opcao.nome }}
            </option>
          </select>
        </div>

        <CampoDeTexto
          :model-value="ficha.imagemUrl ?? ''"
          data-campo="imagem"
          rotulo="Link da foto"
          @update:model-value="ficha.imagemUrl = $event"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Alérgenos"
        ajuda="É esta lista que faz a receita com trigo sumir de quem marcou glúten. Deixar em branco não é dizer que não tem: é o filtro achando que ninguém conferiu."
      >
        <p v-if="erroDosAlergenos" class="gestao-erro" role="alert" data-erro-alergenos>
          {{ erroDosAlergenos }}
        </p>

        <label class="opcional destaque" data-sem-alergenos>
          <input type="checkbox" :checked="semAlergenos" @change="marcarSemAlergenos" />
          <span>Conferi: não tem nenhum destes</span>
        </label>

        <label
          v-for="alergeno in ALERGENOS"
          :key="alergeno.valor"
          class="opcional"
          :data-alergeno="alergeno.valor"
        >
          <input
            type="checkbox"
            :checked="ficha.alergenos.includes(alergeno.valor)"
            @change="alternarAlergeno(alergeno.valor)"
          />
          <span>{{ alergeno.nome }}</span>
        </label>
      </SecaoDoFormulario>

      <SecaoDoFormulario titulo="Ingredientes" ajuda="Um por linha, na ordem em que entram.">
        <div
          v-for="(_, indice) in ficha.ingredientes"
          :key="`ingrediente-${indice}`"
          class="linha"
          :data-ingrediente="indice"
        >
          <CampoDeTexto
            :model-value="ficha.ingredientes[indice] ?? ''"
            rotulo="Ingrediente"
            @update:model-value="ficha.ingredientes[indice] = $event"
          />
          <ion-button
            v-if="ficha.ingredientes.length > 1"
            size="small"
            fill="clear"
            @click="ficha.ingredientes.splice(indice, 1)"
          >
            Tirar
          </ion-button>
        </div>
        <ion-button size="small" fill="outline" @click="ficha.ingredientes.push('')">
          Mais um ingrediente
        </ion-button>
      </SecaoDoFormulario>

      <SecaoDoFormulario titulo="Preparo" ajuda="Um passo por linha.">
        <div
          v-for="(_, indice) in ficha.preparo"
          :key="`passo-${indice}`"
          class="linha"
          :data-passo="indice"
        >
          <CampoDeTexto
            :model-value="ficha.preparo[indice] ?? ''"
            :rotulo="`Passo ${indice + 1}`"
            :linhas="2"
            @update:model-value="ficha.preparo[indice] = $event"
          />
          <ion-button
            v-if="ficha.preparo.length > 1"
            size="small"
            fill="clear"
            @click="ficha.preparo.splice(indice, 1)"
          >
            Tirar
          </ion-button>
        </div>
        <ion-button size="small" fill="outline" @click="ficha.preparo.push('')">
          Mais um passo
        </ion-button>
      </SecaoDoFormulario>

      <!--
        COZ-02: dois campos, nunca um. No app eles aparecem em blocos
        separados e rotulados, para que a leitura tradicional não chegue ao
        aluno com cara de medida de laboratório.
      -->
      <SecaoDoFormulario
        titulo="Nutrição"
        ajuda="O que se mede: calorias, proteína, o que a composição traz. Sem promessa de efeito."
      >
        <CampoDeTexto
          :model-value="ficha.nutricao ?? ''"
          data-campo="nutricao"
          rotulo="Nutrição"
          :linhas="4"
          @update:model-value="ficha.nutricao = $event"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Visão ayurvédica"
        ajuda="O que a tradição associa ao prato: sabores, doshas, estação. É leitura tradicional, e aparece no app dita assim."
      >
        <CampoDeTexto
          :model-value="ficha.ayurveda ?? ''"
          data-campo="ayurveda"
          rotulo="Visão ayurvédica"
          :linhas="4"
          @update:model-value="ficha.ayurveda = $event"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario titulo="Para que serve" ajuda="Os objetivos pelos quais o aluno filtra.">
        <label
          v-for="objetivo in objetivos"
          :key="objetivo.id"
          class="opcional"
          :data-objetivo="objetivo.id"
        >
          <input
            type="checkbox"
            :checked="ficha.objetivoIds.includes(objetivo.id)"
            @change="alternarObjetivo(objetivo.id)"
          />
          <span>{{ objetivo.nome }}</span>
        </label>
      </SecaoDoFormulario>

      <p v-if="erro" class="gestao-erro" role="alert" data-erro>{{ erro }}</p>
      <p v-if="recado" class="recado">{{ recado }}</p>

      <div class="rodape">
        <ion-button expand="block" data-salvar :disabled="salvando" @click="salvar">
          {{ ehNova ? 'Criar como rascunho' : 'Salvar alterações' }}
        </ion-button>
        <ion-button
          v-if="!ehNova && podeEnviar"
          expand="block"
          fill="outline"
          data-enviar-revisao
          :disabled="salvando"
          @click="enviar"
        >
          Enviar para revisão
        </ion-button>
      </div>
    </template>
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import CampoDeTexto from '../componentes/CampoDeTexto.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import SecaoDoFormulario from '../componentes/SecaoDoFormulario.vue';
import { NOME_DO_STATUS, type StatusDoConteudo } from '../servicos/conteudos';
import { listarTermos, type TermoDaCozinha } from '../servicos/cozinha';
import {
  ALERGENOS,
  DIFICULDADES,
  atualizarReceita,
  buscarReceita,
  criarReceita,
  enviarReceitaParaRevisao,
  type FichaDeReceita,
} from '../servicos/receitas';
import { ErroDaApi } from '@/servicos/api';

/**
 * A ficha da receita no celular (F6.5.10, COZ-01 e COZ-02).
 *
 * **COZ-01 — a lista de alérgenos é respondida, não deixada em branco.** No
 * painel, nenhuma caixa marcada ia para a API como `[]`, e `[]` é ambíguo:
 * pode ser "não tem nenhum" ou "ninguém olhou". O filtro da Cozinha trata os
 * dois do mesmo jeito, e é ele que faz a receita com trigo sumir de quem
 * marcou glúten. Aqui existe a resposta "não tem nenhum destes", e sem uma
 * resposta a receita não vai à revisão.
 *
 * **COZ-02 — nutrição e visão ayurvédica em campos separados.** Num campo só,
 * o que a tradição associa chegaria ao aluno misturado ao que se mede.
 */
const rota = useRoute();
const router = useRouter();

const idAtual = ref(String(rota.params.id ?? ''));
const ehNova = computed(() => idAtual.value === '');

function fichaEmBranco(): FichaDeReceita {
  return {
    titulo: '',
    subtitulo: '',
    imagemUrl: '',
    tempoMin: 15,
    dificuldade: 'facil',
    categoriaId: '',
    ingredientes: [''],
    preparo: [''],
    nutricao: '',
    ayurveda: '',
    alergenos: [],
    objetivoIds: [],
  };
}

const ficha = ref<FichaDeReceita>(fichaEmBranco());
const categorias = ref<TermoDaCozinha[]>([]);
const objetivos = ref<TermoDaCozinha[]>([]);

const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref('');
const carregando = ref(false);
const salvando = ref(false);
const semAcesso = ref(false);
const erro = ref('');
const recado = ref('');
const erroDoTitulo = ref('');
const erroDosAlergenos = ref('');

/** A resposta "conferi, não tem nenhum destes" — distinta de não ter olhado. */
const semAlergenos = ref(false);

const alergenosRespondido = computed(() => semAlergenos.value || ficha.value.alergenos.length > 0);

/** Aprovado e sem edição pendente não tem o que revisar, e a API recusa. */
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

const tempoTexto = computed({
  get: () => (ficha.value.tempoMin ? String(ficha.value.tempoMin) : ''),
  set: (valor: string) => {
    ficha.value.tempoMin = Number(valor) || 0;
  },
});

/** Os verbos que a seção 9 do plano proíbe. A API recusa de qualquer jeito. */
const VERBOS_PROIBIDOS =
  /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i;

function alternarAlergeno(valor: string): void {
  const marcado = ficha.value.alergenos.includes(valor);
  ficha.value.alergenos = marcado
    ? ficha.value.alergenos.filter((item) => item !== valor)
    : [...ficha.value.alergenos, valor];

  // Declarar um alérgeno é dizer que tem: as duas respostas não convivem.
  if (!marcado) semAlergenos.value = false;
}

function marcarSemAlergenos(evento: Event): void {
  semAlergenos.value = (evento.target as HTMLInputElement).checked;
  if (semAlergenos.value) ficha.value.alergenos = [];
}

function alternarObjetivo(id: string): void {
  ficha.value.objetivoIds = ficha.value.objetivoIds.includes(id)
    ? ficha.value.objetivoIds.filter((item) => item !== id)
    : [...ficha.value.objetivoIds, id];
}

/** Linha em branco é linha que a pessoa abriu e não usou: não vai para a API. */
function limpar(lista: string[]): string[] {
  return lista.map((item) => item.trim()).filter((item) => item.length > 0);
}

function conferir(): boolean {
  erro.value = '';
  erroDoTitulo.value =
    ficha.value.titulo.trim().length < 3 ? 'Escreva um título com pelo menos 3 letras.' : '';
  if (erroDoTitulo.value) return false;

  if (!ficha.value.categoriaId) {
    erro.value = 'Escolha uma categoria para a receita.';
    return false;
  }
  if (!ficha.value.tempoMin || ficha.value.tempoMin < 1) {
    erro.value = 'Diga o tempo de preparo.';
    return false;
  }

  const textos = [
    ficha.value.titulo,
    ficha.value.subtitulo ?? '',
    ficha.value.nutricao ?? '',
    ficha.value.ayurveda ?? '',
    ...ficha.value.preparo,
  ];
  for (const texto of textos) {
    const achado = VERBOS_PROIBIDOS.exec(texto);
    if (achado) {
      erro.value = `"${achado[0]}" afirma resultado. Descreva o que a tradição associa ou o que a literatura observa, sem prometer efeito.`;
      return false;
    }
  }

  if (limpar(ficha.value.ingredientes).length === 0) {
    erro.value = 'Escreva pelo menos um ingrediente.';
    return false;
  }
  if (limpar(ficha.value.preparo).length === 0) {
    erro.value = 'Escreva pelo menos um passo do preparo.';
    return false;
  }

  return true;
}

function paraEnvio(): FichaDeReceita {
  return {
    ...ficha.value,
    titulo: ficha.value.titulo.trim(),
    subtitulo: ficha.value.subtitulo?.trim() || undefined,
    imagemUrl: ficha.value.imagemUrl?.trim() || undefined,
    nutricao: ficha.value.nutricao?.trim() || undefined,
    ayurveda: ficha.value.ayurveda?.trim() || undefined,
    ingredientes: limpar(ficha.value.ingredientes),
    preparo: limpar(ficha.value.preparo),
  };
}

async function salvar(): Promise<void> {
  if (!conferir()) return;

  salvando.value = true;
  recado.value = '';
  try {
    if (ehNova.value) {
      const criada = await criarReceita(paraEnvio());
      idAtual.value = criada.id;
      await router.replace(`/gestao/receitas/${criada.id}`);
      recado.value = 'Receita criada como rascunho.';
    } else {
      await atualizarReceita(idAtual.value, paraEnvio());
      recado.value =
        status.value === 'APROVADO'
          ? 'Alterações salvas e enviadas para revisão. A versão no ar continua valendo até o master aprovar.'
          : 'Alterações salvas.';
    }
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}

async function enviar(): Promise<void> {
  // COZ-01: a lista de alérgenos é a trava do envio, não um aviso.
  erroDosAlergenos.value = alergenosRespondido.value
    ? ''
    : 'Responda a lista de alérgenos. Se a receita não tem nenhum deles, marque "não tem nenhum destes" — é essa resposta que o filtro usa.';
  if (erroDosAlergenos.value) return;

  if (!conferir()) return;

  salvando.value = true;
  try {
    // A ficha vai junto: o que a pessoa acabou de responder sobre alérgenos
    // precisa estar gravado antes de o master abrir a receita.
    await atualizarReceita(idAtual.value, paraEnvio());
    await enviarReceitaParaRevisao(idAtual.value);
    status.value = 'EM_REVISAO';
    comentario.value = '';
    recado.value = 'Receita enviada para o master revisar.';
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível enviar';
  } finally {
    salvando.value = false;
  }
}

onMounted(async () => {
  try {
    const [cat, obj] = await Promise.all([listarTermos('categorias'), listarTermos('objetivos')]);
    categorias.value = cat;
    objetivos.value = obj;
  } catch {
    // Sem a taxonomia a ficha ainda abre; a categoria é que fica sem opções.
    categorias.value = [];
    objetivos.value = [];
  }

  if (ehNova.value) return;

  carregando.value = true;
  try {
    const dados = await buscarReceita(idAtual.value);
    status.value = (dados.status as StatusDoConteudo) ?? 'RASCUNHO';
    comentario.value = (dados.comentarioRevisao as string) ?? '';

    const branco = fichaEmBranco();
    const alergenos = (dados.alergenos as string[]) ?? [];
    ficha.value = {
      ...branco,
      titulo: (dados.titulo as string) ?? '',
      subtitulo: (dados.subtitulo as string) ?? '',
      imagemUrl: (dados.imagemUrl as string) ?? '',
      tempoMin: (dados.tempoMin as number) ?? 0,
      dificuldade: (dados.dificuldade as string) ?? 'facil',
      categoriaId: (dados.categoriaId as string) ?? '',
      ingredientes: ((dados.ingredientes as string[]) ?? []).concat(''),
      preparo: ((dados.preparo as string[]) ?? []).concat(''),
      nutricao: (dados.nutricao as string) ?? '',
      ayurveda: (dados.ayurveda as string) ?? '',
      alergenos,
      destaqueHoje: (dados.destaqueHoje as boolean) ?? false,
      objetivoIds: (dados.objetivoIds as string[]) ?? [],
    };
  } catch (problema) {
    if (problema instanceof ErroDaApi && (problema.status === 403 || problema.status === 404)) {
      semAcesso.value = true;
    } else {
      erro.value =
        problema instanceof Error ? problema.message : 'Não foi possível abrir a receita';
    }
  } finally {
    carregando.value = false;
  }
});
</script>

<style scoped>
.gestao-campo-grupo {
  margin-bottom: 14px;
}

.obrigatorio {
  color: var(--life-azul);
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

.opcional {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 40px;
  font-size: 0.88rem;
  color: var(--life-texto);
}

.opcional.destaque {
  margin-bottom: 8px;
  padding: 8px 10px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-superficie);
  font-weight: 600;
}

.linha {
  margin-bottom: 4px;
}

.recado {
  margin: 10px 0;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}

.rodape {
  display: grid;
  gap: 8px;
  margin-bottom: 24px;
}
</style>
