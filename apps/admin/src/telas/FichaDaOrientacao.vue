<template>
  <section>
    <header class="topo">
      <div>
        <h1 class="titulo">{{ ehNova ? 'Nova orientação' : 'Orientação ayurvédica' }}</h1>
        <p class="subtitulo">
          Entra no rodízio da aba Ayurveda depois que o professor master aprovar.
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

        <div class="linha">
          <label class="campo">
            <span>Título</span>
            <input v-model="ficha.titulo" name="titulo" type="text" maxlength="120" />
          </label>

          <label class="campo estreito">
            <span>Dosha</span>
            <select v-model="ficha.dosha" name="dosha">
              <option v-for="opcao in DOSHAS" :key="opcao.valor" :value="opcao.valor">
                {{ opcao.nome }}
              </option>
            </select>
          </label>
        </div>

        <label class="campo">
          <span>Resumo <em>(o texto do cartão)</em></span>
          <textarea v-model="ficha.resumo" name="resumo" rows="2" maxlength="400"></textarea>
        </label>

        <label class="campo">
          <span>Imagem <em>(endereço, opcional)</em></span>
          <input v-model="ficha.imagemUrl" name="imagemUrl" type="text" maxlength="500" />
        </label>
      </fieldset>

      <fieldset class="bloco">
        <legend>Os dois saberes</legend>
        <p class="ajuda">
          Ficam em campos separados de propósito. Misturados num texto só, a leitura tradicional
          passaria por ciência.
        </p>

        <label class="campo">
          <span>Leitura tradicional</span>
          <textarea v-model="ficha.tradicao" name="tradicao" rows="5" maxlength="4000"></textarea>
        </label>

        <label class="campo">
          <span>Observação científica <em>(opcional)</em></span>
          <textarea
            v-model="ficha.fisiologia"
            name="fisiologia"
            rows="4"
            maxlength="4000"
          ></textarea>
        </label>

        <p class="ajuda">
          Descreva o que a tradição associa ou o que a literatura observa. Não escreva que a
          orientação produz um resultado.
        </p>
      </fieldset>

      <fieldset class="bloco">
        <legend>Ações do dia</legend>
        <p class="ajuda">De duas a quatro. São o que a pessoa faz hoje, não um conselho geral.</p>

        <div v-for="(_, indice) in ficha.acoes" :key="`acao-${indice}`" class="item">
          <span class="numero">{{ indice + 1 }}</span>
          <input
            v-model="ficha.acoes[indice]"
            :name="`acao-${indice}`"
            type="text"
            maxlength="200"
          />
          <button type="button" class="tirar" @click="tirar(indice)">Tirar</button>
        </div>

        <button
          v-if="ficha.acoes.length < 4"
          type="button"
          name="mais-acao"
          class="mais"
          @click="ficha.acoes.push('')"
        >
          Mais uma ação
        </button>
      </fieldset>

      <fieldset class="bloco">
        <legend>No rodízio</legend>
        <label class="caixa">
          <input v-model="ficha.ativo" name="ativo" type="checkbox" />
          <span>Entra no rodízio da aba Ayurveda</span>
        </label>
        <p class="ajuda">Desmarcar aposenta a orientação sem apagar e sem recomeçar a aprovação.</p>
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

        <router-link to="/orientacoes" class="link">Voltar</router-link>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NOME_DO_STATUS, type StatusDoConteudo } from '../servicos/conteudos.js';
import {
  DOSHAS,
  atualizarOrientacao,
  buscarOrientacao,
  criarOrientacao,
  enviarOrientacaoParaRevisao,
  type FichaDeOrientacao,
} from '../servicos/orientacoes.js';

const rota = useRoute();
const router = useRouter();

const ehNova = computed(() => rota.params.id === undefined);
const status = ref<StatusDoConteudo>('RASCUNHO');
const comentario = ref<string | null>(null);
const carregando = ref(false);
const salvando = ref(false);
const erro = ref('');
const recado = ref('');

// Aprovado e sem edição pendente não tem o que revisar, e a API recusa: mexer
// no status da linha publicada tiraria do ar o que o app mostra agora. Quando
// existe edição pendente, o status visível é o dela (EM_REVISAO ou DEVOLVIDO),
// nunca APROVADO — então esta condição não esconde o reenvio de uma devolvida.
const podeEnviar = computed(() => status.value !== 'EM_REVISAO' && status.value !== 'APROVADO');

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

function tirar(indice: number) {
  if (ficha.value.acoes.length > 2) ficha.value.acoes.splice(indice, 1);
}

/** Os verbos que a seção 9 do plano proíbe. A API recusa de qualquer jeito. */
const VERBOS_PROIBIDOS =
  /\b(reduz|melhora|cura|elimina|garante|previne|trata|fortalece|desintoxica)\w*\b/i;

function limpar(lista: string[]): string[] {
  return lista.map((item) => item.trim()).filter((item) => item.length > 0);
}

function conferir(): string {
  if (ficha.value.titulo.trim().length < 3) return 'Escreva um título com pelo menos 3 letras.';
  if (ficha.value.resumo.trim().length < 10) return 'Escreva o resumo que aparece no cartão.';
  if (ficha.value.tradicao.trim().length < 10) return 'Escreva a leitura tradicional.';

  const acoes = limpar(ficha.value.acoes);
  if (acoes.length < 2) return 'Escreva pelo menos duas ações para o dia.';
  if (acoes.length > 4) return 'No máximo quatro ações: mais do que isso ninguém faz num dia.';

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
      return `"${achado[0]}" afirma resultado. Descreva o que a tradição associa ou o que a literatura observa, sem prometer efeito.`;
    }
  }

  return '';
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
      const criada = await criarOrientacao(paraEnvio());
      await router.replace(`/orientacoes/${criada.id}`);
      recado.value = 'Orientação criada como rascunho.';
    } else {
      await atualizarOrientacao(String(rota.params.id), paraEnvio());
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
    await enviarOrientacaoParaRevisao(String(rota.params.id));
    status.value = 'EM_REVISAO';
    recado.value = 'Orientação enviada para o master revisar.';
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível enviar';
  }
}

onMounted(async () => {
  if (ehNova.value) return;

  carregando.value = true;
  try {
    const dados = await buscarOrientacao(String(rota.params.id));
    status.value = dados.status as StatusDoConteudo;
    comentario.value = (dados.comentarioRevisao as string) ?? null;

    ficha.value = {
      dosha: dados.dosha as string,
      titulo: dados.titulo as string,
      resumo: dados.resumo as string,
      tradicao: dados.tradicao as string,
      fisiologia: (dados.fisiologia as string) ?? '',
      acoes: (dados.acoes as string[]) ?? ['', ''],
      imagemUrl: (dados.imagemUrl as string) ?? '',
      ativo: (dados.ativo as boolean) ?? true,
    };
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível abrir a orientação';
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

.linha .campo.estreito {
  flex: 0 0 200px;
}

.caixa {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  font-size: 0.88rem;
  color: var(--texto-medio);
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
