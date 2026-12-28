<template>
  <MolduraDaGestao
    :titulo="ehNova ? 'Nova orientação' : 'Orientação'"
    voltar-para="/gestao/orientacoes"
  >
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>

    <div v-else-if="semAcesso" class="gestao-vazio" data-sem-acesso>
      Esta orientação não é sua. Cada pessoa abre e edita só o que escreveu; quem publica para todo
      mundo é o master.
    </div>

    <template v-else>
      <p v-if="!ehNova" class="situacao">
        {{ NOME_DO_STATUS[status] }}
        <span v-if="comentario" class="devolucao">{{ comentario }}</span>
      </p>

      <SecaoDoFormulario
        titulo="A orientação"
        ajuda="Para qual dosha ela fala, e o que o cartão diz."
      >
        <div class="gestao-campo-grupo" data-campo="dosha">
          <label class="gestao-rotulo" for="dosha">Dosha</label>
          <select id="dosha" v-model="ficha.dosha" class="gestao-campo">
            <option v-for="opcao in DOSHAS" :key="opcao.valor" :value="opcao.valor">
              {{ opcao.nome }}
            </option>
          </select>
        </div>

        <CampoDeTexto
          v-model="ficha.titulo"
          data-campo="titulo"
          rotulo="Título"
          obrigatorio
          :erro="erroDoTitulo"
        />

        <CampoDeTexto
          v-model="ficha.resumo"
          data-campo="resumo"
          rotulo="Resumo do cartão"
          obrigatorio
          :linhas="2"
        />

        <CampoDeTexto
          :model-value="ficha.imagemUrl ?? ''"
          data-campo="imagem"
          rotulo="Link da imagem"
          @update:model-value="ficha.imagemUrl = $event"
        />
      </SecaoDoFormulario>

      <!--
        Seção 9: dois campos, nunca um. O app mostra os dois com rótulos
        próprios, para que a leitura tradicional não chegue ao aluno com a
        autoridade de um achado de laboratório.
      -->
      <SecaoDoFormulario
        titulo="O que a tradição associa"
        ajuda="A leitura ayurvédica, dita como leitura: o que a tradição associa a este dosha nesta época."
      >
        <CampoDeTexto
          v-model="ficha.tradicao"
          data-campo="tradicao"
          rotulo="Leitura tradicional"
          obrigatorio
          :linhas="5"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="O que a fisiologia descreve"
        ajuda="Opcional. O que a literatura observa sobre o mesmo assunto, sem prometer efeito."
      >
        <CampoDeTexto
          :model-value="ficha.fisiologia ?? ''"
          data-campo="fisiologia"
          rotulo="Leitura fisiológica"
          :linhas="5"
          @update:model-value="ficha.fisiologia = $event"
        />
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Ações para o dia"
        ajuda="De duas a quatro. Mais do que quatro ninguém faz num dia, e a lista deixa de ser seguida."
      >
        <div
          v-for="(_, indice) in ficha.acoes"
          :key="`acao-${indice}`"
          class="linha"
          :data-acao="indice"
        >
          <CampoDeTexto
            :model-value="ficha.acoes[indice] ?? ''"
            :rotulo="`Ação ${indice + 1}`"
            @update:model-value="ficha.acoes[indice] = $event"
          />
          <ion-button
            v-if="ficha.acoes.length > 2"
            size="small"
            fill="clear"
            :data-tirar-acao="indice"
            @click="ficha.acoes.splice(indice, 1)"
          >
            Tirar
          </ion-button>
        </div>

        <ion-button
          v-if="ficha.acoes.length < 4"
          size="small"
          fill="outline"
          data-nova-acao
          @click="ficha.acoes.push('')"
        >
          Mais uma ação
        </ion-button>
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
import {
  DOSHAS,
  atualizarOrientacao,
  buscarOrientacao,
  criarOrientacao,
  enviarOrientacaoParaRevisao,
  type FichaDeOrientacao,
} from '../servicos/orientacoes';
import { ErroDaApi } from '@/servicos/api';

/**
 * A ficha da orientação ayurvédica no celular (F6.5.10).
 *
 * Os dois campos de leitura — o que a tradição associa e o que a fisiologia
 * descreve — são separados aqui porque são separados no app. A seção 9 do
 * plano não deixa apresentar leitura tradicional como achado científico, e a
 * forma mais simples de cumprir isso é não dar à pessoa um campo único onde
 * as duas caibam juntas.
 *
 * O limite de quatro ações não é estética: uma lista de dez ações para o dia
 * não é seguida, e uma orientação que ninguém segue é uma orientação que não
 * existe.
 */
const rota = useRoute();
const router = useRouter();

const idAtual = ref(String(rota.params.id ?? ''));
const ehNova = computed(() => idAtual.value === '');

function fichaEmBranco(): FichaDeOrientacao {
  return {
    dosha: 'vata',
    titulo: '',
    resumo: '',
    tradicao: '',
    fisiologia: '',
    acoes: ['', ''],
    imagemUrl: '',
    ativo: true,
  };
}

const ficha = ref<FichaDeOrientacao>(fichaEmBranco());

const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref('');
const carregando = ref(false);
const salvando = ref(false);
const semAcesso = ref(false);
const erro = ref('');
const recado = ref('');
const erroDoTitulo = ref('');

/** Aprovado e sem edição pendente não tem o que revisar, e a API recusa. */
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

/** Os verbos que a seção 9 do plano proíbe. A API recusa de qualquer jeito. */
const VERBOS_PROIBIDOS =
  /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i;

function limpar(lista: string[]): string[] {
  return lista.map((item) => item.trim()).filter((item) => item.length > 0);
}

function conferir(): boolean {
  erro.value = '';
  erroDoTitulo.value =
    ficha.value.titulo.trim().length < 3 ? 'Escreva um título com pelo menos 3 letras.' : '';
  if (erroDoTitulo.value) return false;

  if (ficha.value.resumo.trim().length < 10) {
    erro.value = 'Escreva o resumo que aparece no cartão.';
    return false;
  }
  if (ficha.value.tradicao.trim().length < 10) {
    erro.value = 'Escreva a leitura tradicional.';
    return false;
  }

  const acoes = limpar(ficha.value.acoes);
  if (acoes.length < 2) {
    erro.value = 'Escreva pelo menos duas ações para o dia.';
    return false;
  }
  if (acoes.length > 4) {
    erro.value = 'No máximo quatro ações: mais do que isso ninguém faz num dia.';
    return false;
  }

  const textos = [
    ficha.value.titulo,
    ficha.value.resumo,
    ficha.value.tradicao,
    ficha.value.fisiologia ?? '',
    ...acoes,
  ];
  for (const texto of textos) {
    const achado = VERBOS_PROIBIDOS.exec(texto);
    if (achado) {
      erro.value = `"${achado[0]}" afirma resultado. Descreva o que a tradição associa ou o que a literatura observa, sem prometer efeito.`;
      return false;
    }
  }

  return true;
}

function paraEnvio(): FichaDeOrientacao {
  return {
    ...ficha.value,
    titulo: ficha.value.titulo.trim(),
    resumo: ficha.value.resumo.trim(),
    tradicao: ficha.value.tradicao.trim(),
    fisiologia: ficha.value.fisiologia?.trim() || undefined,
    imagemUrl: ficha.value.imagemUrl?.trim() || undefined,
    acoes: limpar(ficha.value.acoes),
  };
}

async function salvar(): Promise<void> {
  if (!conferir()) return;

  salvando.value = true;
  recado.value = '';
  try {
    if (ehNova.value) {
      const criada = await criarOrientacao(paraEnvio());
      idAtual.value = criada.id;
      await router.replace(`/gestao/orientacoes/${criada.id}`);
      recado.value = 'Orientação criada como rascunho.';
    } else {
      await atualizarOrientacao(idAtual.value, paraEnvio());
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
  if (!conferir()) return;

  salvando.value = true;
  try {
    await atualizarOrientacao(idAtual.value, paraEnvio());
    await enviarOrientacaoParaRevisao(idAtual.value);
    status.value = 'EM_REVISAO';
    comentario.value = '';
    recado.value = 'Orientação enviada para o master revisar.';
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível enviar';
  } finally {
    salvando.value = false;
  }
}

onMounted(async () => {
  if (ehNova.value) return;

  carregando.value = true;
  try {
    const dados = await buscarOrientacao(idAtual.value);
    status.value = (dados.status as StatusDoConteudo) ?? 'RASCUNHO';
    comentario.value = (dados.comentarioRevisao as string) ?? '';

    const branco = fichaEmBranco();
    const acoes = (dados.acoes as string[]) ?? [];
    ficha.value = {
      ...branco,
      dosha: (dados.dosha as string) ?? 'vata',
      titulo: (dados.titulo as string) ?? '',
      resumo: (dados.resumo as string) ?? '',
      tradicao: (dados.tradicao as string) ?? '',
      fisiologia: (dados.fisiologia as string) ?? '',
      // Duas linhas é o piso da ficha: uma orientação gravada com uma só
      // abriria sem onde escrever a segunda.
      acoes: acoes.length >= 2 ? acoes : [...acoes, ...branco.acoes].slice(0, 2),
      imagemUrl: (dados.imagemUrl as string) ?? '',
      ativo: (dados.ativo as boolean) ?? true,
    };
  } catch (problema) {
    if (problema instanceof ErroDaApi && (problema.status === 403 || problema.status === 404)) {
      semAcesso.value = true;
    } else {
      erro.value =
        problema instanceof Error ? problema.message : 'Não foi possível abrir a orientação';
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
