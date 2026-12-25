<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Minhas anotações</h1>
        <p class="subtitulo">
          O que você escrever aqui fica guardado com você, e só você lê. Dá para baixar tudo em
          Privacidade, quando quiser.
        </p>

        <!--
          O campo vem antes da lista: quem abre esta tela quase sempre abre
          para escrever, e rolar até o fim para achar onde escrever é o tipo de
          atrito que faz a função não ser usada.
        -->
        <section class="escrita">
          <label class="campo">
            <span class="rotulo">{{ editando ? 'Reescrevendo' : 'Escrever' }}</span>
            <textarea
              v-model="texto"
              name="texto"
              rows="4"
              maxlength="4000"
              placeholder="Como foi a prática de hoje?"
            ></textarea>
          </label>

          <p v-if="erro" class="erro">{{ erro }}</p>

          <div class="acoes">
            <button
              type="button"
              class="botao"
              data-acao="salvar"
              :disabled="salvando"
              @click="salvar"
            >
              {{ salvando ? 'Salvando...' : editando ? 'Salvar a alteração' : 'Guardar' }}
            </button>
            <button v-if="editando" type="button" class="link" data-acao="cancelar" @click="limpar">
              Deixar como estava
            </button>
          </div>
        </section>

        <p v-if="carregando" class="recado">Carregando...</p>

        <p v-else-if="anotacoes.length === 0" class="recado">
          Nada escrito ainda. Quando quiser anotar como foi uma prática, uma leitura ou um dia, é
          aqui.
        </p>

        <ul v-else class="lista">
          <li v-for="nota in anotacoes" :key="nota.id" class="nota" :data-nota="nota.id">
            <p class="dia">{{ diaPorExtenso(nota.dia) }}</p>
            <p class="texto">{{ nota.texto }}</p>
            <div class="nota-acoes">
              <button type="button" class="link" data-acao="editar" @click="editar(nota)">
                Reescrever
              </button>
              <button type="button" class="link" data-acao="apagar" @click="apagar(nota)">
                Apagar
              </button>
            </div>
          </li>
        </ul>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import {
  apagarAnotacao,
  listarAnotacoes,
  salvarAnotacao,
  type Anotacao,
} from '@/servicos/anotacoes';
import { diaDeHoje } from '@/servicos/aprender';

/**
 * "Minhas anotações" (P-06).
 *
 * A política de privacidade já publicada lista "Anotações — textos que você
 * escreve em Minhas anotações" entre os dados coletados. Esta é a tela que
 * faz a promessa virar verdade.
 *
 * A nota é só da pessoa: não aparece em painel nenhum, sai na exportação do
 * EU-05 e some com a conta (AUTH-07).
 */
const router = useRouter();

const anotacoes = ref<Anotacao[]>([]);
const carregando = ref(true);
const salvando = ref(false);
const erro = ref('');
const texto = ref('');
const editando = ref<string | null>(null);

/** "25/12/2026" — a data como ela é escrita no Brasil. */
function diaPorExtenso(dia: string): string {
  const [ano, mes, diaDoMes] = dia.split('-');
  return `${diaDoMes}/${mes}/${ano}`;
}

function limpar(): void {
  texto.value = '';
  editando.value = null;
  erro.value = '';
}

function editar(nota: Anotacao): void {
  editando.value = nota.id;
  texto.value = nota.texto;
  erro.value = '';
}

async function carregar(): Promise<void> {
  carregando.value = true;
  try {
    anotacoes.value = await listarAnotacoes();
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível carregar';
  } finally {
    carregando.value = false;
  }
}

async function salvar(): Promise<void> {
  // Nota vazia não é nota: salvar nada apagaria o texto pela metade, e para
  // apagar existe o botão de apagar.
  if (texto.value.trim().length === 0) {
    erro.value = 'Escreva alguma coisa antes de guardar.';
    return;
  }

  salvando.value = true;
  erro.value = '';
  try {
    const salva = await salvarAnotacao({
      ...(editando.value ? { id: editando.value } : {}),
      dia: diaDeHoje(),
      texto: texto.value.trim(),
    });

    const antiga = anotacoes.value.findIndex((nota) => nota.id === salva.id);
    if (antiga >= 0) anotacoes.value.splice(antiga, 1, salva);
    else anotacoes.value.unshift(salva);

    limpar();
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível guardar';
  } finally {
    salvando.value = false;
  }
}

async function apagar(nota: Anotacao): Promise<void> {
  try {
    await apagarAnotacao(nota.id);
    anotacoes.value = anotacoes.value.filter((outra) => outra.id !== nota.id);
    if (editando.value === nota.id) limpar();
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível apagar';
  }
}

onMounted(carregar);
</script>

<style scoped>
.conteudo {
  padding: 18px 18px calc(28px + var(--ion-safe-area-bottom, 0px));
}

.voltar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.9rem;
}

.titulo {
  margin: 12px 0 4px;
  font-family: var(--life-serif);
  font-size: 1.5rem;
  color: var(--life-texto);
}

.subtitulo {
  margin: 0 0 18px;
  font-size: 0.88rem;
  line-height: 1.45;
  color: var(--life-texto-suave);
}

.escrita {
  padding: 14px;
  background: var(--life-superficie);
  border: 1px solid var(--life-borda);
  border-radius: 14px;
}

.campo {
  display: block;
}

.rotulo {
  display: block;
  margin-bottom: 6px;
  font-size: 0.82rem;
  color: var(--life-texto-suave);
}

textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--life-borda);
  border-radius: 10px;
  background: var(--life-fundo);
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1.45;
  color: var(--life-texto);
  resize: vertical;
}

.acoes {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 12px;
}

.botao {
  padding: 10px 20px;
  border: 0;
  border-radius: 999px;
  background: var(--life-verde);
  color: #fff;
  font-size: 0.92rem;
}

.botao:disabled {
  opacity: 0.6;
}

.link {
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.86rem;
}

.erro {
  margin: 10px 0 0;
  font-size: 0.86rem;
  color: #9c3b3b;
}

.recado {
  margin: 20px 0 0;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--life-texto-suave);
}

.lista {
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
}

.nota {
  margin-bottom: 12px;
  padding: 14px;
  background: var(--life-cartao);
  border-radius: 14px;
}

.dia {
  margin: 0 0 6px;
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  color: var(--life-texto-suave);
}

.texto {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.5;
  color: var(--life-texto);
  white-space: pre-wrap;
}

.nota-acoes {
  display: flex;
  gap: 16px;
  margin-top: 10px;
}
</style>
