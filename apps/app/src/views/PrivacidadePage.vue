<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Privacidade</h1>
        <p class="subtitulo">
          Os seus dados são seus. Aqui você leva, apaga ou encerra, quando quiser.
        </p>

        <p v-if="erro" class="erro">{{ erro }}</p>

        <section class="acao">
          <h2 class="acao-titulo">Baixar meus dados</h2>
          <p class="acao-texto">
            Um arquivo com o seu cadastro, as suas respostas, os seus check-ins e o seu histórico.
            Não inclui a sua senha.
          </p>
          <button
            type="button"
            class="botao"
            data-acao="baixar"
            :disabled="ocupado"
            @click="baixar"
          >
            {{ baixando ? 'Preparando...' : 'Baixar meus dados' }}
          </button>
        </section>

        <section class="acao">
          <h2 class="acao-titulo">Apagar meus dados de saúde</h2>
          <p class="acao-texto">
            Apaga as condições, as alergias e o seu perfil ayurvédico, e retira a sua autorização
            para usá-los. <strong>Sua conta continua.</strong>
          </p>

          <button
            v-if="confirmando !== 'saude'"
            type="button"
            class="botao claro"
            data-acao="apagar-saude"
            :disabled="ocupado"
            @click="confirmando = 'saude'"
          >
            Apagar dados de saúde
          </button>

          <div v-else class="confirmacao">
            <p class="confirmacao-texto">
              Sem esses dados, as recomendações ficam <strong>mais conservadoras</strong>: o app
              deixa de saber o que precisa evitar e passa a sugerir práticas mais suaves. Isto não
              apaga a sua conta nem o seu histórico.
            </p>
            <div class="confirmacao-botoes">
              <button type="button" class="cancelar" data-acao="cancelar" @click="confirmando = ''">
                Manter meus dados
              </button>
              <button
                type="button"
                class="apagar-mesmo"
                data-acao="apagar-saude-mesmo"
                :disabled="ocupado"
                @click="apagarSaude"
              >
                Apagar mesmo assim
              </button>
            </div>
          </div>

          <p v-if="saudeApagada" class="feito">Pronto. Os seus dados de saúde foram apagados.</p>
        </section>

        <!-- AUTH-07 -->
        <section class="acao">
          <h2 class="acao-titulo">Excluir minha conta</h2>
          <p class="acao-texto">Apaga tudo: cadastro, respostas, histórico e progresso.</p>

          <button
            v-if="confirmando !== 'conta'"
            type="button"
            class="botao perigo"
            data-acao="excluir-conta"
            :disabled="ocupado"
            @click="confirmando = 'conta'"
          >
            Excluir minha conta
          </button>

          <div v-else class="confirmacao">
            <p class="confirmacao-texto">
              Isto apaga a sua conta, as suas respostas e o seu histórico.
              <strong>Não dá para desfazer.</strong>
            </p>
            <div class="confirmacao-botoes">
              <button type="button" class="cancelar" data-acao="cancelar" @click="confirmando = ''">
                Manter minha conta
              </button>
              <button
                type="button"
                class="apagar-mesmo"
                data-acao="excluir-mesmo"
                :disabled="ocupado"
                @click="excluir"
              >
                Apagar mesmo assim
              </button>
            </div>
          </div>
        </section>

        <!-- PRIV-04: a política fica à mão, não só no cadastro. -->
        <button
          type="button"
          class="link"
          data-acao="politica"
          @click="router.push('/politica-de-privacidade')"
        >
          Política de privacidade
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { apagarDadosDeSaude, baixarMeusDados } from '@/servicos/privacidade';
import { excluirConta } from '@/servicos/conta';

/**
 * Privacidade do aluno (EU-05).
 *
 * As três ações que a LGPD garante, num lugar só. As duas destrutivas pedem
 * confirmação e **dizem o efeito antes** — quem apaga os dados de saúde
 * precisa saber que a recomendação muda, e não descobrir depois.
 */

const router = useRouter();
const confirmando = ref<'' | 'saude' | 'conta'>('');
const baixando = ref(false);
const apagando = ref(false);
const saudeApagada = ref(false);
const erro = ref('');

const ocupado = computed(() => baixando.value || apagando.value);

async function baixar(): Promise<void> {
  baixando.value = true;
  erro.value = '';
  try {
    await baixarMeusDados();
  } catch {
    erro.value = 'Não foi possível preparar o arquivo agora.';
  } finally {
    baixando.value = false;
  }
}

async function apagarSaude(): Promise<void> {
  apagando.value = true;
  erro.value = '';
  try {
    await apagarDadosDeSaude();
    saudeApagada.value = true;
    confirmando.value = '';
  } catch {
    erro.value = 'Não foi possível apagar agora. Tente de novo.';
  } finally {
    apagando.value = false;
  }
}

async function excluir(): Promise<void> {
  apagando.value = true;
  erro.value = '';
  try {
    await excluirConta();
    await router.push('/');
  } catch {
    erro.value = 'Não foi possível excluir agora. Tente de novo.';
  } finally {
    apagando.value = false;
  }
}
</script>

<style scoped>
.conteudo {
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(18px + var(--ion-safe-area-top, 0px)) 18px 18px;
}

.voltar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 12px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  cursor: pointer;
}

.titulo {
  margin: 0;
  font-family: var(--life-fonte-titulo);
  font-size: 1.6rem;
  color: var(--life-azul);
}

.subtitulo {
  margin: 4px 0 18px;
  font-size: 0.9rem;
  color: var(--life-cinza-texto);
}

.acao {
  margin-bottom: 18px;
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(14, 48, 80, 0.08);
}

.acao-titulo {
  margin: 0 0 4px;
  font-size: 1rem;
  color: var(--life-azul);
}

.acao-texto {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: var(--life-cinza-texto);
}

.botao {
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 12px;
  background: var(--life-azul);
  color: #fff;
  font-size: 0.9rem;
  cursor: pointer;
}

.botao.claro {
  /* Sem a borda, o botão claro se perde no fundo creme da página. */
  border: 1px solid var(--life-verde-claro);
  background: var(--life-verde-suave);
  color: var(--life-verde-texto);
}

.botao.perigo {
  background: none;
  border: 1px solid #c0392b;
  color: #c0392b;
}

.botao:disabled {
  opacity: 0.6;
}

.confirmacao {
  padding: 12px;
  border-radius: 12px;
  background: var(--life-areia, #f4efe6);
}

.confirmacao-texto {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: var(--life-azul);
}

.confirmacao-botoes {
  display: flex;
  gap: 8px;
}

.cancelar,
.apagar-mesmo {
  flex: 1;
  padding: 10px;
  border-radius: 10px;
  font-size: 0.85rem;
  cursor: pointer;
}

.cancelar {
  border: 1px solid var(--life-azul);
  background: none;
  color: var(--life-azul);
}

.apagar-mesmo {
  border: 0;
  background: #c0392b;
  color: #fff;
}

.feito {
  margin: 10px 0 0;
  font-size: 0.85rem;
  color: var(--life-verde-texto);
}

.erro {
  margin: 0 0 12px;
  font-size: 0.85rem;
  color: #c0392b;
}

.link {
  display: block;
  width: 100%;
  padding: 10px;
  background: none;
  border: 0;
  color: var(--life-verde-texto);
  font-size: 0.85rem;
  cursor: pointer;
}
</style>
