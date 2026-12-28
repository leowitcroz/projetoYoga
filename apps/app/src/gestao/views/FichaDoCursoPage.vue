<template>
  <MolduraDaGestao :titulo="ehNovo ? 'Novo curso' : 'Curso'" voltar-para="/gestao/cursos">
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>

    <div v-else-if="semAcesso" class="gestao-vazio" data-sem-acesso>
      Este curso não é seu. Cada professor abre e edita só o que escreveu; quem publica para todo
      mundo é o master.
    </div>

    <template v-else>
      <p v-if="!ehNovo" class="situacao">
        {{ NOME_DO_STATUS[status] }}
        <span v-if="comentario" class="devolucao">{{ comentario }}</span>
      </p>

      <SecaoDoFormulario
        titulo="O curso"
        ajuda="Ele só aparece na aba Aprender depois que o professor master aprovar."
      >
        <CampoDeTexto
          v-model="ficha.titulo"
          data-campo="titulo"
          rotulo="Título"
          obrigatorio
          :erro="erroDoTitulo"
        />

        <CampoDeTexto v-model="descricao" data-campo="descricao" rotulo="Descrição" :linhas="3" />

        <div class="gestao-campo-grupo" data-campo="tema">
          <label class="gestao-rotulo" for="tema">Tema</label>
          <select id="tema" v-model="ficha.tema" class="gestao-campo">
            <option v-for="opcao in TEMAS" :key="opcao.valor" :value="opcao.valor">
              {{ opcao.nome }}
            </option>
          </select>
        </div>

        <div class="gestao-campo-grupo" data-campo="nivel">
          <label class="gestao-rotulo" for="nivel">Nível</label>
          <select id="nivel" v-model.number="ficha.nivel" class="gestao-campo">
            <option v-for="nivel in [1, 2, 3, 4, 5]" :key="nivel" :value="nivel">
              {{ nivel }}
            </option>
          </select>
        </div>

        <CampoDeTexto v-model="professor" data-campo="professor" rotulo="Professor" />
        <CampoDeTexto v-model="capaUrl" data-campo="capa" rotulo="Link da capa" />
      </SecaoDoFormulario>

      <SecaoDoFormulario
        titulo="Aulas"
        ajuda="A ordem aqui é a ordem no app. Um curso precisa de pelo menos uma aula para ir à revisão."
      >
        <article
          v-for="(aula, indice) in ficha.aulas"
          :key="`aula-${indice}`"
          class="aula"
          data-aula
        >
          <header class="aula-topo">
            <span class="numero">Aula {{ indice + 1 }}</span>
            <div class="mover">
              <button
                type="button"
                class="mover-botao"
                data-subir
                :disabled="indice === 0"
                :aria-label="`Subir a aula ${indice + 1}`"
                @click="mover(indice, indice - 1)"
              >
                ↑
              </button>
              <button
                type="button"
                class="mover-botao"
                data-descer
                :disabled="indice === ficha.aulas.length - 1"
                :aria-label="`Descer a aula ${indice + 1}`"
                @click="mover(indice, indice + 1)"
              >
                ↓
              </button>
              <button
                type="button"
                class="mover-botao"
                data-tirar
                :aria-label="`Tirar a aula ${indice + 1}`"
                @click="ficha.aulas.splice(indice, 1)"
              >
                ×
              </button>
            </div>
          </header>

          <CampoDeTexto
            v-model="aula.titulo"
            data-campo="aula-titulo"
            rotulo="Título da aula"
            obrigatorio
          />

          <div class="gestao-campo-grupo" data-campo="aula-tipo">
            <label class="gestao-rotulo" :for="`aula-tipo-${indice}`">Formato</label>
            <select :id="`aula-tipo-${indice}`" v-model="aula.tipo" class="gestao-campo">
              <option v-for="opcao in TIPOS_DE_AULA" :key="opcao.valor" :value="opcao.valor">
                {{ opcao.nome }}
              </option>
            </select>
          </div>

          <CampoDeTexto
            :model-value="String(aula.duracaoMin)"
            data-campo="aula-duracao"
            rotulo="Duração em minutos"
            @update:model-value="aula.duracaoMin = Number($event) || 0"
          />

          <CampoDeTexto
            v-if="aula.tipo === 'texto'"
            :model-value="aula.texto ?? ''"
            data-campo="aula-texto"
            rotulo="Texto da aula"
            :linhas="6"
            @update:model-value="aula.texto = $event"
          />

          <template v-else>
            <div class="gestao-campo-grupo" data-campo="aula-provedor">
              <label class="gestao-rotulo" :for="`aula-provedor-${indice}`"
                >Onde está o vídeo</label
              >
              <select
                :id="`aula-provedor-${indice}`"
                v-model="aula.videoProvedor"
                class="gestao-campo"
              >
                <option value="youtube">YouTube</option>
                <option value="direto">Arquivo nosso</option>
              </select>
            </div>

            <CampoDeTexto
              :model-value="aula.videoId ?? ''"
              data-campo="aula-video"
              rotulo="Identificador ou endereço"
              @update:model-value="aula.videoId = $event"
            />
          </template>
        </article>

        <p v-if="semAulas" class="gestao-vazio">
          Nenhuma aula ainda. Um curso precisa de pelo menos uma para ir à revisão.
        </p>

        <ion-button size="small" fill="outline" data-nova-aula @click="novaAula">
          Mais uma aula
        </ion-button>
      </SecaoDoFormulario>

      <p v-if="erro" class="gestao-erro" role="alert" data-erro>{{ erro }}</p>
      <p v-if="recado" class="recado">{{ recado }}</p>

      <div class="rodape">
        <ion-button expand="block" data-salvar :disabled="salvando" @click="salvar">
          {{ ehNovo ? 'Criar como rascunho' : 'Salvar alterações' }}
        </ion-button>
        <ion-button
          v-if="!ehNovo && podeEnviar && !semAulas"
          expand="block"
          fill="outline"
          data-enviar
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
  TEMAS,
  TIPOS_DE_AULA,
  atualizarCurso,
  buscarCurso,
  criarCurso,
  enviarCursoParaRevisao,
  type AulaDaFicha,
  type FichaDeCurso,
} from '../servicos/cursos';
import { ErroDaApi } from '@/servicos/api';

/**
 * A ficha do curso no celular (F6.5.9).
 *
 * Curso e aulas numa tela só, como no painel: a aula não tem vida própria no
 * fluxo de aprovação, e um formulário por aula faria o professor salvar seis
 * vezes para publicar um curso de seis aulas — com seis chances de o master
 * receber meio curso.
 *
 * A ordem das aulas muda por botão, não por arrastar, pelo mesmo motivo da
 * trilha: no celular o gesto de arrastar disputa com o de rolar.
 */
const rota = useRoute();
const router = useRouter();

const idAtual = ref(String(rota.params.id ?? ''));
const ehNovo = computed(() => idAtual.value === '');

function fichaEmBranco(): FichaDeCurso {
  return { titulo: '', tema: 'yoga', nivel: 1, aulas: [] };
}

const ficha = ref<FichaDeCurso>(fichaEmBranco());
const descricao = ref('');
const professor = ref('');
const capaUrl = ref('');

const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref('');
const carregando = ref(false);
const salvando = ref(false);
const semAcesso = ref(false);
const erro = ref('');
const recado = ref('');
const erroDoTitulo = ref('');

const semAulas = computed(() => ficha.value.aulas.length === 0);

/** Aprovado e sem edição pendente não tem o que revisar, e a API recusa. */
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

/**
 * Os verbos que a seção 9 do plano proíbe.
 *
 * A API recusa de qualquer jeito. O aviso aqui é para a pessoa não escrever o
 * curso inteiro no celular e descobrir o problema num erro genérico ao salvar.
 */
const VERBOS_PROIBIDOS =
  /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i;

function novaAula(): void {
  ficha.value.aulas.push({ titulo: '', tipo: 'video', duracaoMin: 10, videoProvedor: 'youtube' });
}

function mover(de: number, para: number): void {
  const lista = ficha.value.aulas;
  if (para < 0 || para >= lista.length) return;

  const [aula] = lista.splice(de, 1);
  if (!aula) return;

  lista.splice(para, 0, aula);
}

function conferir(): boolean {
  erro.value = '';
  erroDoTitulo.value =
    ficha.value.titulo.trim().length < 3 ? 'Escreva um título com pelo menos 3 letras.' : '';
  if (erroDoTitulo.value) return false;

  const textos = [
    ficha.value.titulo,
    descricao.value,
    ...ficha.value.aulas.flatMap((aula) => [aula.titulo, aula.descricao ?? '', aula.texto ?? '']),
  ];
  for (const texto of textos) {
    const achado = VERBOS_PROIBIDOS.exec(texto);
    if (achado) {
      erro.value = `"${achado[0]}" afirma resultado. Descreva o que a tradição associa ou o que a literatura observa, sem prometer efeito.`;
      return false;
    }
  }

  const semTitulo = ficha.value.aulas.findIndex((aula) => aula.titulo.trim().length < 3);
  if (semTitulo >= 0) {
    erro.value = `Escreva o título da aula ${semTitulo + 1}.`;
    return false;
  }

  return true;
}

function paraEnvio(): FichaDeCurso {
  return {
    ...ficha.value,
    titulo: ficha.value.titulo.trim(),
    descricao: descricao.value.trim() || undefined,
    capaUrl: capaUrl.value.trim() || undefined,
    professor: professor.value.trim() || undefined,
    aulas: ficha.value.aulas.map((aula) => ({
      ...aula,
      titulo: aula.titulo.trim(),
      descricao: aula.descricao?.trim() || undefined,
      // O formato manda no resto: aula de leitura não leva vídeo, e aula de
      // vídeo não leva texto — senão a aula guardaria uma versão que ninguém vê.
      texto: aula.tipo === 'texto' ? aula.texto?.trim() || undefined : undefined,
      videoProvedor: aula.tipo === 'texto' ? undefined : aula.videoProvedor,
      videoId: aula.tipo === 'texto' ? undefined : aula.videoId?.trim() || undefined,
    })),
  };
}

async function salvar(): Promise<void> {
  if (!conferir()) return;

  salvando.value = true;
  recado.value = '';
  try {
    if (ehNovo.value) {
      const criado = await criarCurso(paraEnvio());
      idAtual.value = criado.id;
      await router.replace(`/gestao/cursos/${criado.id}`);
      recado.value = 'Curso criado como rascunho.';
    } else {
      await atualizarCurso(idAtual.value, paraEnvio());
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
    // A ficha vai junto, como nas outras três. Quem corrige o que o master
    // pediu e toca direto aqui mandaria de volta o texto que ele devolveu, e
    // a correção ficaria só no celular.
    await atualizarCurso(idAtual.value, paraEnvio());
    await enviarCursoParaRevisao(idAtual.value);
    status.value = 'EM_REVISAO';
    comentario.value = '';
    recado.value = 'Curso enviado para o master revisar.';
  } catch (problema) {
    erro.value = problema instanceof Error ? problema.message : 'Não foi possível enviar';
  } finally {
    salvando.value = false;
  }
}

onMounted(async () => {
  if (ehNovo.value) return;

  carregando.value = true;
  try {
    const dados = await buscarCurso(idAtual.value);
    status.value = (dados.status as StatusDoConteudo) ?? 'RASCUNHO';
    comentario.value = (dados.comentarioRevisao as string) ?? '';
    descricao.value = (dados.descricao as string) ?? '';
    professor.value = (dados.professor as string) ?? '';
    capaUrl.value = (dados.capaUrl as string) ?? '';

    ficha.value = {
      ...fichaEmBranco(),
      titulo: (dados.titulo as string) ?? '',
      tema: (dados.tema as string) ?? 'yoga',
      nivel: (dados.nivel as number) ?? 1,
      aulas: ((dados.aulas as AulaDaFicha[]) ?? []).map((aula) => ({
        id: aula.id,
        titulo: aula.titulo,
        descricao: aula.descricao ?? '',
        tipo: aula.tipo,
        duracaoMin: aula.duracaoMin,
        videoProvedor: aula.videoProvedor ?? 'youtube',
        videoId: aula.videoId ?? '',
        texto: aula.texto ?? '',
      })),
    };
  } catch (problema) {
    if (problema instanceof ErroDaApi && (problema.status === 403 || problema.status === 404)) {
      semAcesso.value = true;
    } else {
      erro.value = problema instanceof Error ? problema.message : 'Não foi possível abrir o curso';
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

.aula {
  margin-bottom: 16px;
  padding: 14px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
}

.aula-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.numero {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--life-texto-suave);
}

.mover {
  display: flex;
  gap: 4px;
}

/* 40px é o alvo mínimo que o dedo acerta sem mirar. */
.mover-botao {
  width: 40px;
  height: 40px;
  border: 1px solid var(--life-borda);
  border-radius: var(--life-raio-pequeno);
  background: var(--life-superficie);
  color: var(--life-texto-suave);
  font-size: 1rem;
  cursor: pointer;
}

.mover-botao[disabled] {
  opacity: 0.35;
  cursor: default;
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
