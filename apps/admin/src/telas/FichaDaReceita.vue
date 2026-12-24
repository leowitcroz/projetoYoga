<template>
  <section>
    <header class="topo">
      <div>
        <h1 class="titulo">{{ ehNova ? 'Nova receita' : 'Receita' }}</h1>
        <p class="subtitulo">
          A receita só aparece na aba Cozinha depois que o professor master aprovar.
        </p>
      </div>
      <span v-if="!ehNova" class="marca" :class="status.toLowerCase()">
        {{ NOME_DO_STATUS[status] }}
      </span>
    </header>

    <p v-if="comentario" class="devolucao">Devolvida pelo master: {{ comentario }}</p>
    <p v-if="carregando" class="recado">Carregando...</p>

    <form v-else class="formulario" @submit.prevent="salvar">
      <fieldset class="bloco">
        <legend>Identificação</legend>

        <label class="campo">
          <span>Título</span>
          <input v-model="ficha.titulo" name="titulo" type="text" maxlength="120" />
        </label>

        <label class="campo">
          <span>Subtítulo <em>(opcional)</em></span>
          <input v-model="ficha.subtitulo" name="subtitulo" type="text" maxlength="160" />
        </label>

        <div class="linha">
          <label class="campo">
            <span>Tempo de preparo (min)</span>
            <input v-model.number="ficha.tempoMin" name="tempoMin" type="number" min="1" />
          </label>

          <label class="campo">
            <span>Dificuldade</span>
            <select v-model="ficha.dificuldade" name="dificuldade">
              <option v-for="opcao in DIFICULDADES" :key="opcao.valor" :value="opcao.valor">
                {{ opcao.nome }}
              </option>
            </select>
          </label>

          <label class="campo">
            <span>Categoria</span>
            <select v-model="ficha.categoriaId" name="categoriaId">
              <option value="">Escolha...</option>
              <option v-for="termo in categorias" :key="termo.id" :value="termo.id">
                {{ termo.nome }}
              </option>
            </select>
          </label>
        </div>

        <label class="campo">
          <span>Etiqueta de destaque <em>(opcional)</em></span>
          <input
            v-model="ficha.destaqueTag"
            name="destaqueTag"
            type="text"
            maxlength="40"
            placeholder="Digestão e leveza"
          />
        </label>

        <label class="campo">
          <span>Imagem <em>(endereço, opcional)</em></span>
          <input v-model="ficha.imagemUrl" name="imagemUrl" type="text" maxlength="500" />
        </label>
      </fieldset>

      <fieldset class="bloco">
        <legend>Objetivos</legend>
        <p class="ajuda">São eles que fazem a receita aparecer nos filtros da aba Cozinha.</p>
        <div class="caixas">
          <label v-for="termo in objetivos" :key="termo.id" class="caixa">
            <input v-model="ficha.objetivoIds" type="checkbox" :value="termo.id" />
            <span>{{ termo.nome }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="bloco">
        <legend>Ingredientes</legend>
        <div v-for="(_, indice) in ficha.ingredientes" :key="`ing-${indice}`" class="item">
          <input
            v-model="ficha.ingredientes[indice]"
            :name="`ingrediente-${indice}`"
            type="text"
            maxlength="200"
          />
          <button type="button" class="tirar" @click="tirar(ficha.ingredientes, indice)">
            Tirar
          </button>
        </div>
        <button
          type="button"
          name="mais-ingrediente"
          class="mais"
          @click="ficha.ingredientes.push('')"
        >
          Mais um ingrediente
        </button>
      </fieldset>

      <fieldset class="bloco">
        <legend>Preparo</legend>
        <div v-for="(_, indice) in ficha.preparo" :key="`passo-${indice}`" class="item">
          <span class="numero">{{ indice + 1 }}</span>
          <input
            v-model="ficha.preparo[indice]"
            :name="`passo-${indice}`"
            type="text"
            maxlength="500"
          />
          <button type="button" class="tirar" @click="tirar(ficha.preparo, indice)">Tirar</button>
        </div>
        <button type="button" name="mais-passo" class="mais" @click="ficha.preparo.push('')">
          Mais um passo
        </button>
      </fieldset>

      <fieldset class="bloco">
        <legend>Os dois saberes</legend>
        <p class="ajuda">
          Ficam em campos separados de propósito. Misturados num texto só, a leitura tradicional
          passaria por ciência.
        </p>

        <label class="campo">
          <span>Nutrição</span>
          <textarea v-model="ficha.nutricao" name="nutricao" rows="4" maxlength="2000"></textarea>
        </label>

        <label class="campo">
          <span>Ayurveda</span>
          <textarea v-model="ficha.ayurveda" name="ayurveda" rows="4" maxlength="2000"></textarea>
        </label>

        <p class="ajuda">
          Descreva o que a tradição associa ou o que a literatura observa. Não escreva que a receita
          produz um resultado.
        </p>
      </fieldset>

      <fieldset class="bloco">
        <legend>Alérgenos</legend>
        <p class="ajuda">
          Marque tudo que a receita leva. É o que faz a receita sumir de quem não pode comer.
        </p>
        <div class="caixas">
          <label v-for="opcao in ALERGENOS" :key="opcao.valor" class="caixa">
            <input v-model="ficha.alergenos" type="checkbox" :value="opcao.valor" />
            <span>{{ opcao.nome }}</span>
          </label>
        </div>

        <label class="caixa destaque">
          <input v-model="ficha.destaqueHoje" name="destaqueHoje" type="checkbox" />
          <span>Entra em "Para você hoje"</span>
        </label>
      </fieldset>

      <p v-if="erro" class="erro">{{ erro }}</p>
      <p v-if="recado" class="sucesso">{{ recado }}</p>

      <div class="rodape">
        <button type="submit" class="botao" :disabled="salvando">
          {{ salvando ? 'Salvando...' : 'Salvar' }}
        </button>

        <button v-if="!ehNova && podeEnviar" type="button" class="botao secundario" @click="enviar">
          Enviar para revisão
        </button>

        <router-link to="/receitas" class="link">Voltar</router-link>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NOME_DO_STATUS, type StatusDoConteudo } from '../servicos/conteudos.js';
import { listarTermos, type TermoDaCozinha } from '../servicos/cozinha.js';
import {
  ALERGENOS,
  DIFICULDADES,
  atualizarReceita,
  buscarReceita,
  criarReceita,
  enviarReceitaParaRevisao,
  type FichaDeReceita,
} from '../servicos/receitas.js';

const rota = useRoute();
const router = useRouter();

const ehNova = computed(() => rota.params.id === undefined);
const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref<string | null>(null);
const carregando = ref(false);
const salvando = ref(false);
const erro = ref('');
const recado = ref('');
const categorias = ref<TermoDaCozinha[]>([]);
const objetivos = ref<TermoDaCozinha[]>([]);

// Aprovado e sem edição pendente não tem o que revisar, e a API recusa: mexer
// no status da linha publicada tiraria do ar o que o app mostra agora. Quando
// existe edição pendente, o status visível é o dela (EM_REVISAO ou DEVOLVIDO),
// nunca APROVADO — então esta condição não esconde o reenvio de uma devolvida.
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

function fichaEmBranco(): FichaDeReceita {
  return {
    titulo: '',
    subtitulo: '',
    imagemUrl: '',
    tempoMin: 15,
    dificuldade: 'facil',
    destaqueTag: '',
    categoriaId: '',
    ingredientes: [''],
    preparo: [''],
    nutricao: '',
    ayurveda: '',
    alergenos: [],
    destaqueHoje: false,
    objetivoIds: [],
  };
}

const ficha = ref<FichaDeReceita>(fichaEmBranco());

function tirar(lista: string[], indice: number) {
  if (lista.length > 1) lista.splice(indice, 1);
}

/**
 * Os verbos que a seção 9 do plano proíbe.
 *
 * A API recusa de qualquer jeito. O aviso aqui é para a pessoa não escrever a
 * receita inteira e descobrir o problema num erro genérico ao salvar.
 */
const VERBOS_PROIBIDOS =
  /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i;

function conferir(): string {
  if (ficha.value.titulo.trim().length < 3) return 'Escreva um título com pelo menos 3 letras.';
  if (!ficha.value.categoriaId) return 'Escolha uma categoria para a receita.';
  if (!ficha.value.tempoMin || ficha.value.tempoMin < 1) return 'Diga o tempo de preparo.';

  const textos = [
    ficha.value.titulo,
    ficha.value.subtitulo ?? '',
    ficha.value.destaqueTag ?? '',
    ficha.value.nutricao ?? '',
    ficha.value.ayurveda ?? '',
    ...ficha.value.preparo,
  ];
  for (const texto of textos) {
    const achado = VERBOS_PROIBIDOS.exec(texto);
    if (achado) {
      return `"${achado[0]}" afirma resultado. Descreva o que a tradição associa ou o que a literatura observa, sem prometer efeito.`;
    }
  }

  if (limpar(ficha.value.ingredientes).length === 0) return 'Escreva pelo menos um ingrediente.';
  if (limpar(ficha.value.preparo).length === 0) return 'Escreva pelo menos um passo do preparo.';

  return '';
}

/** Linha em branco é linha que a pessoa abriu e não usou: não vai para a API. */
function limpar(lista: string[]): string[] {
  return lista.map((item) => item.trim()).filter((item) => item.length > 0);
}

function paraEnvio(): FichaDeReceita {
  return {
    ...ficha.value,
    titulo: ficha.value.titulo.trim(),
    subtitulo: ficha.value.subtitulo?.trim() || undefined,
    imagemUrl: ficha.value.imagemUrl?.trim() || undefined,
    destaqueTag: ficha.value.destaqueTag?.trim() || undefined,
    nutricao: ficha.value.nutricao?.trim() || undefined,
    ayurveda: ficha.value.ayurveda?.trim() || undefined,
    ingredientes: limpar(ficha.value.ingredientes),
    preparo: limpar(ficha.value.preparo),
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
    if (ehNova.value) {
      const criada = await criarReceita(paraEnvio());
      await router.replace(`/receitas/${criada.id}`);
      recado.value = 'Receita criada como rascunho.';
    } else {
      await atualizarReceita(String(rota.params.id), paraEnvio());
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
    await enviarReceitaParaRevisao(String(rota.params.id));
    status.value = 'EM_REVISAO';
    recado.value = 'Receita enviada para o master revisar.';
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível enviar';
  }
}

onMounted(async () => {
  [categorias.value, objetivos.value] = await Promise.all([
    listarTermos('categorias'),
    listarTermos('objetivos'),
  ]);

  if (ehNova.value) return;

  carregando.value = true;
  try {
    const dados = await buscarReceita(String(rota.params.id));
    status.value = dados.status as StatusDoConteudo;
    comentario.value = (dados.comentarioRevisao as string) ?? null;

    const branco = fichaEmBranco();
    ficha.value = {
      ...branco,
      titulo: dados.titulo as string,
      subtitulo: (dados.subtitulo as string) ?? '',
      imagemUrl: (dados.imagemUrl as string) ?? '',
      tempoMin: dados.tempoMin as number,
      dificuldade: (dados.dificuldade as string) ?? 'facil',
      destaqueTag: (dados.destaqueTag as string) ?? '',
      categoriaId: dados.categoriaId as string,
      ingredientes: ((dados.ingredientes as string[]) ?? []).concat(''),
      preparo: ((dados.preparo as string[]) ?? []).concat(''),
      nutricao: (dados.nutricao as string) ?? '',
      ayurveda: (dados.ayurveda as string) ?? '',
      alergenos: (dados.alergenos as string[]) ?? [],
      destaqueHoje: (dados.destaqueHoje as boolean) ?? false,
      objetivoIds: (dados.objetivoIds as string[]) ?? [],
    };
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível abrir a receita';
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
  color: var(--texto-suave);
}

.marca {
  flex: none;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
}

.marca.rascunho {
  background: #eef1f4;
  color: var(--texto-medio);
}

.marca.em_revisao {
  background: #fdf1e0;
  color: #8a5a20;
}

.marca.aprovado {
  background: #e6efea;
  color: var(--verde);
}

.marca.devolvido {
  background: #fbe9e9;
  color: #a33;
}

.devolucao {
  margin: 0 0 16px;
  padding: 12px 14px;
  background: #fbe9e9;
  border-radius: 10px;
  font-size: 0.88rem;
  color: #a33;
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
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--texto-suave);
}

.campo {
  display: block;
  margin-bottom: 12px;
}

.campo span {
  display: block;
  margin-bottom: 4px;
  font-size: 0.85rem;
  color: var(--texto-medio);
}

.campo em {
  font-style: normal;
  color: var(--texto-suave);
}

input[type='text'],
input[type='number'],
select,
textarea {
  width: 100%;
  padding: 9px 11px;
  font: inherit;
  color: var(--texto);
  background: #fff;
  border: 1px solid var(--borda-forte);
  border-radius: 8px;
}

textarea {
  resize: vertical;
}

.linha {
  display: flex;
  gap: 12px;
}

.linha .campo {
  flex: 1;
}

.caixas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}

.caixa {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
  color: var(--texto-medio);
}

.caixa.destaque {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--borda);
}

.item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.numero {
  flex: none;
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  font-size: 0.78rem;
  color: var(--texto-suave);
  background: var(--borda);
  border-radius: 50%;
}

.tirar,
.mais {
  flex: none;
  padding: 7px 12px;
  font-size: 0.82rem;
  color: var(--texto-medio);
  background: #fff;
  border: 1px solid var(--borda-forte);
  border-radius: 8px;
  cursor: pointer;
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
  opacity: 0.6;
  cursor: default;
}

.botao.secundario {
  background: #fff;
  color: var(--texto-medio);
  border: 1px solid var(--borda-forte);
}

.link {
  color: var(--azul);
  font-size: 0.88rem;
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

.recado {
  padding: 32px;
  text-align: center;
  color: var(--texto-suave);
  background: #fff;
  border: 1px solid var(--borda);
  border-radius: 12px;
}
</style>
