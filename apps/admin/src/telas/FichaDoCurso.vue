<template>
  <section>
    <header class="topo">
      <div>
        <h1 class="titulo">{{ ehNovo ? 'Novo curso' : 'Curso' }}</h1>
        <p class="subtitulo">
          O curso só aparece na aba Aprender depois que o professor master aprovar.
        </p>
      </div>
      <span v-if="!ehNovo" class="marca" :class="status.toLowerCase()">
        {{ NOME_DO_STATUS[status] }}
      </span>
    </header>

    <p v-if="comentario" class="devolucao">Devolvido pelo master: {{ comentario }}</p>
    <p v-if="carregando" class="recado">Carregando...</p>

    <form v-else class="formulario" @submit.prevent="salvar">
      <fieldset class="bloco">
        <legend>Identificação</legend>

        <label class="campo">
          <span>Título</span>
          <input v-model="ficha.titulo" name="titulo" type="text" maxlength="120" />
        </label>

        <label class="campo">
          <span>Descrição <em>(opcional)</em></span>
          <textarea v-model="ficha.descricao" name="descricao" rows="3" maxlength="1000"></textarea>
        </label>

        <div class="linha">
          <label class="campo">
            <span>Tema</span>
            <select v-model="ficha.tema" name="tema">
              <option v-for="opcao in TEMAS" :key="opcao.valor" :value="opcao.valor">
                {{ opcao.nome }}
              </option>
            </select>
          </label>

          <label class="campo">
            <span>Nível (1 a 5)</span>
            <input v-model.number="ficha.nivel" name="nivel" type="number" min="1" max="5" />
          </label>

          <label class="campo">
            <span>Professor <em>(opcional)</em></span>
            <input v-model="ficha.professor" name="professor" type="text" maxlength="120" />
          </label>
        </div>

        <label class="campo">
          <span>Capa <em>(endereço, opcional)</em></span>
          <input v-model="ficha.capaUrl" name="capaUrl" type="text" maxlength="300" />
        </label>
      </fieldset>

      <fieldset class="bloco">
        <legend>Aulas</legend>
        <p class="ajuda">
          A ordem aqui é a ordem no app. Um curso precisa de pelo menos uma aula para ir à revisão.
        </p>

        <article
          v-for="(aula, indice) in ficha.aulas"
          :key="`aula-${indice}`"
          class="aula"
          :data-aula="indice"
        >
          <header class="aula-topo">
            <span class="numero">{{ indice + 1 }}</span>
            <div class="aula-acoes">
              <button
                type="button"
                class="tirar"
                data-acao="subir"
                :disabled="indice === 0"
                @click="subir(indice)"
              >
                Subir
              </button>
              <button type="button" class="tirar" data-acao="tirar-aula" @click="tirarAula(indice)">
                Tirar
              </button>
            </div>
          </header>

          <label class="campo">
            <span>Título da aula</span>
            <input v-model="aula.titulo" name="aula-titulo" type="text" maxlength="120" />
          </label>

          <div class="linha">
            <label class="campo">
              <span>Formato</span>
              <select v-model="aula.tipo" name="aula-tipo">
                <option v-for="opcao in TIPOS_DE_AULA" :key="opcao.valor" :value="opcao.valor">
                  {{ opcao.nome }}
                </option>
              </select>
            </label>

            <label class="campo">
              <span>Duração (min)</span>
              <input v-model.number="aula.duracaoMin" name="aula-duracao" type="number" min="1" />
            </label>
          </div>

          <template v-if="aula.tipo === 'texto'">
            <label class="campo">
              <span>Texto da aula</span>
              <textarea
                v-model="aula.texto"
                name="aula-texto"
                rows="5"
                maxlength="20000"
              ></textarea>
            </label>
          </template>

          <template v-else>
            <div class="linha">
              <label class="campo">
                <span>Onde está o vídeo</span>
                <select v-model="aula.videoProvedor" name="aula-provedor">
                  <option value="youtube">YouTube</option>
                  <option value="direto">Arquivo nosso</option>
                </select>
              </label>

              <label class="campo">
                <span>Identificador ou endereço</span>
                <input v-model="aula.videoId" name="aula-video" type="text" maxlength="300" />
              </label>
            </div>
          </template>
        </article>

        <button type="button" name="nova-aula" class="mais" data-acao="nova-aula" @click="novaAula">
          Mais uma aula
        </button>
      </fieldset>

      <p v-if="erro" class="erro">{{ erro }}</p>
      <p v-if="recado" class="sucesso">{{ recado }}</p>
      <p v-if="!ehNovo && semAulas" class="ajuda">
        Um curso precisa de pelo menos uma aula para ir à revisão.
      </p>

      <div class="rodape">
        <button type="button" class="botao" data-acao="salvar" :disabled="salvando" @click="salvar">
          {{ salvando ? 'Salvando...' : 'Salvar' }}
        </button>

        <button
          v-if="!ehNovo && podeEnviar"
          type="button"
          class="botao secundario"
          data-acao="revisao"
          :disabled="semAulas"
          @click="enviar"
        >
          Enviar para revisão
        </button>

        <router-link to="/cursos" class="link">Voltar</router-link>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NOME_DO_STATUS, type StatusDoConteudo } from '../servicos/conteudos.js';
import {
  TEMAS,
  TIPOS_DE_AULA,
  atualizarCurso,
  buscarCurso,
  criarCurso,
  enviarCursoParaRevisao,
  type AulaDaFicha,
  type FichaDeCurso,
} from '../servicos/cursos.js';

/**
 * A ficha do curso (F5.1b).
 *
 * Curso e aulas numa tela só: a aula não tem vida própria no fluxo de
 * aprovação, e um formulário por aula faria o professor salvar seis vezes
 * para publicar um curso de seis aulas — com seis chances de o master receber
 * meio curso.
 */
const rota = useRoute();
const router = useRouter();

const ehNovo = computed(() => rota.params.id === undefined);
const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref<string | null>(null);
const carregando = ref(false);
const salvando = ref(false);
const erro = ref('');
const recado = ref('');

function fichaEmBranco(): FichaDeCurso {
  return {
    titulo: '',
    descricao: '',
    tema: 'yoga',
    nivel: 1,
    capaUrl: '',
    professor: '',
    aulas: [],
  };
}

const ficha = ref<FichaDeCurso>(fichaEmBranco());

const semAulas = computed(() => ficha.value.aulas.length === 0);

// Aprovado e sem edição pendente não tem o que revisar, e a API recusa.
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

function novaAula(): void {
  ficha.value.aulas.push({ titulo: '', tipo: 'video', duracaoMin: 10, videoProvedor: 'youtube' });
}

function tirarAula(indice: number): void {
  ficha.value.aulas.splice(indice, 1);
}

/** Subir é trocar com a de cima: a ordem no app é a ordem desta lista. */
function subir(indice: number): void {
  if (indice === 0) return;
  const aulas = ficha.value.aulas;
  [aulas[indice - 1], aulas[indice]] = [aulas[indice]!, aulas[indice - 1]!];
}

/**
 * Os verbos que a seção 9 do plano proíbe.
 *
 * A API recusa de qualquer jeito. O aviso aqui é para a pessoa não escrever o
 * curso inteiro e descobrir o problema num erro genérico ao salvar.
 */
const VERBOS_PROIBIDOS =
  /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i;

function conferir(): string {
  if (ficha.value.titulo.trim().length < 3) return 'Escreva um título com pelo menos 3 letras.';

  const textos = [
    ficha.value.titulo,
    ficha.value.descricao ?? '',
    ...ficha.value.aulas.flatMap((aula) => [aula.titulo, aula.descricao ?? '', aula.texto ?? '']),
  ];
  for (const texto of textos) {
    const achado = VERBOS_PROIBIDOS.exec(texto);
    if (achado) {
      return `"${achado[0]}" afirma resultado. Descreva o que a tradição associa ou o que a literatura observa, sem prometer efeito.`;
    }
  }

  const semTitulo = ficha.value.aulas.findIndex((aula) => aula.titulo.trim().length < 3);
  if (semTitulo >= 0) return `Escreva o título da aula ${semTitulo + 1}.`;

  return '';
}

function paraEnvio(): FichaDeCurso {
  return {
    ...ficha.value,
    titulo: ficha.value.titulo.trim(),
    descricao: ficha.value.descricao?.trim() || undefined,
    capaUrl: ficha.value.capaUrl?.trim() || undefined,
    professor: ficha.value.professor?.trim() || undefined,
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

async function salvar() {
  erro.value = '';
  recado.value = '';

  const problema = conferir();
  if (problema) {
    erro.value = problema;
    return;
  }

  salvando.value = true;
  try {
    if (ehNovo.value) {
      const criado = await criarCurso(paraEnvio());
      await router.replace(`/cursos/${criado.id}`);
      recado.value = 'Curso criado como rascunho.';
    } else {
      await atualizarCurso(String(rota.params.id), paraEnvio());
      recado.value =
        status.value === 'APROVADO'
          ? 'Alterações salvas e enviadas para revisão. A versão no ar continua valendo até o master aprovar.'
          : 'Alterações salvas.';
    }
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível salvar';
  } finally {
    salvando.value = false;
  }
}

async function enviar() {
  erro.value = '';
  try {
    await enviarCursoParaRevisao(String(rota.params.id));
    status.value = 'EM_REVISAO';
    recado.value = 'Curso enviado para o master revisar.';
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível enviar';
  }
}

onMounted(async () => {
  if (ehNovo.value) return;

  carregando.value = true;
  try {
    const dados = await buscarCurso(String(rota.params.id));
    status.value = dados.status as StatusDoConteudo;
    comentario.value = (dados.comentarioRevisao as string) ?? null;

    ficha.value = {
      ...fichaEmBranco(),
      titulo: dados.titulo as string,
      descricao: (dados.descricao as string) ?? '',
      tema: (dados.tema as string) ?? 'yoga',
      nivel: (dados.nivel as number) ?? 1,
      capaUrl: (dados.capaUrl as string) ?? '',
      professor: (dados.professor as string) ?? '',
      aulas: ((dados.aulas as AulaDaFicha[]) ?? []).map((aula) => ({
        id: aula.id,
        titulo: aula.titulo,
        descricao: aula.descricao ?? '',
        tipo: aula.tipo,
        duracaoMin: aula.duracaoMin,
        videoProvedor: aula.videoProvedor ?? 'youtube',
        videoId: aula.videoId ?? '',
        capaUrl: aula.capaUrl ?? '',
        texto: aula.texto ?? '',
      })),
    };
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível abrir o curso';
  } finally {
    carregando.value = false;
  }
});
</script>

<style scoped>
.topo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.titulo {
  margin: 0;
  font-size: 1.5rem;
  color: #0e3050;
}

.subtitulo {
  margin: 4px 0 0;
  font-size: 0.9rem;
  color: #5a6b7b;
}

.marca {
  padding: 4px 10px;
  border-radius: 999px;
  background: #eef2f6;
  font-size: 0.8rem;
  text-transform: capitalize;
}

.marca.aprovado {
  background: #e4f3e8;
  color: #1d6b35;
}

.marca.em_revisao {
  background: #fdf3e3;
  color: #7a5200;
}

.marca.devolvido {
  background: #fbe9e9;
  color: #a33;
}

.devolucao {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fbe9e9;
  color: #a33;
  font-size: 0.9rem;
}

.formulario {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.bloco {
  border: 1px solid #dde4ea;
  border-radius: 10px;
  padding: 16px;
}

legend {
  padding: 0 6px;
  font-weight: 600;
  color: #0e3050;
}

.campo {
  display: block;
  margin-bottom: 12px;
  font-size: 0.88rem;
  color: #41505e;
}

.campo span {
  display: block;
  margin-bottom: 4px;
}

.campo input,
.campo select,
.campo textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #cdd7e0;
  border-radius: 6px;
  font-size: 0.92rem;
  font-family: inherit;
}

.linha {
  display: flex;
  gap: 12px;
}

.linha .campo {
  flex: 1;
}

.ajuda {
  margin: 0 0 12px;
  font-size: 0.84rem;
  color: #5a6b7b;
}

.aula {
  margin-bottom: 14px;
  padding: 12px;
  border: 1px solid #e6ebf0;
  border-radius: 8px;
  background: #fafcfd;
}

.aula-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.aula-acoes {
  display: flex;
  gap: 6px;
}

.numero {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: #0e3050;
  color: #fff;
  font-size: 0.8rem;
}

.tirar,
.mais {
  padding: 6px 10px;
  border: 1px solid #cdd7e0;
  border-radius: 6px;
  background: #fff;
  font-size: 0.82rem;
  cursor: pointer;
}

.tirar:disabled {
  opacity: 0.5;
  cursor: default;
}

.erro {
  margin: 0;
  color: #a33;
  font-size: 0.9rem;
}

.sucesso {
  margin: 0;
  color: #1d6b35;
  font-size: 0.9rem;
}

.rodape {
  display: flex;
  align-items: center;
  gap: 12px;
}

.botao {
  padding: 10px 18px;
  border: 0;
  border-radius: 8px;
  background: #0e3050;
  color: #fff;
  font-size: 0.92rem;
  cursor: pointer;
}

.botao.secundario {
  background: #fff;
  border: 1px solid #0e3050;
  color: #0e3050;
}

.botao:disabled {
  opacity: 0.5;
  cursor: default;
}

.link {
  color: #0e3050;
  font-size: 0.9rem;
}
</style>
