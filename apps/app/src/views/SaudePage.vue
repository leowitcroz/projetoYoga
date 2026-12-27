<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="fundo" aria-hidden="true"></div>

      <div class="layout">
        <!-- Espaço da paisagem, sem conteúdo -->
        <div class="lateral" aria-hidden="true"></div>

        <section class="painel">
          <header class="topo">
            <button type="button" class="voltar" aria-label="Voltar" @click="voltar">
              <ion-icon :icon="chevronBackOutline" />
            </button>

            <ol v-if="!editando" class="passos" :aria-label="rotuloPasso">
              <li v-for="i in total" :key="i" class="ponto" :class="{ feito: i <= passo }"></li>
            </ol>

            <button v-if="!editando" type="button" class="pular" data-acao="pular" @click="pular">
              Pular
            </button>
          </header>

          <p v-if="!editando" class="passo-texto">Passo {{ passo }} de {{ total }}</p>

          <h1 class="titulo">Saúde e bem-estar</h1>
          <p class="subtitulo">
            Para sua segurança, nos conte sobre alguma condição que devemos considerar.
          </p>

          <ul class="condicoes">
            <li v-for="condicao in condicoes" :key="condicao.id">
              <label class="condicao" :class="{ marcada: marcadas.includes(condicao.id) }">
                <img :src="condicao.icone" alt="" class="icone" />
                <span class="nome">{{ condicao.nome }}</span>
                <input
                  v-model="marcadas"
                  type="checkbox"
                  :value="condicao.id"
                  :data-campo="condicao.id"
                  class="marca-real"
                />
                <span class="chave" aria-hidden="true"><span class="bolinha"></span></span>
              </label>
            </li>
          </ul>

          <p class="aviso">
            <img :src="iconeInfo" alt="" class="icone-aviso" />
            <span>
              Essas informações nos ajudam a recomendar práticas mais seguras e adequadas. Não
              substituem avaliação médica.
            </span>
          </p>

          <button type="button" class="continuar" data-acao="continuar" @click="continuar">
            {{ editando ? 'Salvar' : 'Continuar' }}
            <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
          </button>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { arrowForwardOutline, chevronBackOutline } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import iconeAnsiedade from '@/assets/icones/saude/ansiedade.png';
import iconeArticulares from '@/assets/icones/saude/articulares.png';
import iconeCardiacas from '@/assets/icones/saude/cardiacas.png';
import iconeDiabetes from '@/assets/icones/saude/diabetes.png';
import iconeGastrointestinais from '@/assets/icones/saude/gastrointestinais.png';
import iconeGestacao from '@/assets/icones/saude/gestacao.png';
import iconeGlaucoma from '@/assets/icones/saude/glaucoma.png';
import iconeHipertensao from '@/assets/icones/saude/hipertensao.png';
import iconeInfo from '@/assets/icones/saude/info.png';
import iconeOutras from '@/assets/icones/saude/outras.png';
import iconeRespiratorios from '@/assets/icones/saude/respiratorios.png';
import { guardarSaude } from '@/servicos/respostas';
import { buscarCondicoes, salvarCondicoes } from '@/servicos/eu';

/**
 * Passo 3 do cadastro — e, com `?editar=1`, a tela de rever as condições a
 * partir de Eu (EU-04).
 *
 * É a mesma tela porque é a mesma pergunta, com os mesmos ícones e o mesmo
 * aviso de que isto não substitui avaliação médica. O que muda é o destino:
 * no cadastro a resposta fica no aparelho até a conta existir; em edição vai
 * direto para a API.
 */
const router = useRouter();
const rota = useRoute();
const editando = computed(() => rota.query.editar === '1');
const passo = 3;
const total = 6;
const rotuloPasso = computed(() => 'Passo ' + passo + ' de ' + total);

const condicoes = [
  { id: 'cardiacas', nome: 'Condições cardíacas', icone: iconeCardiacas },
  { id: 'respiratorios', nome: 'Problemas respiratórios', icone: iconeRespiratorios },
  { id: 'diabetes', nome: 'Diabetes', icone: iconeDiabetes },
  { id: 'hipertensao', nome: 'Hipertensão', icone: iconeHipertensao },
  { id: 'articulares', nome: 'Problemas articulares', icone: iconeArticulares },
  { id: 'gastrointestinais', nome: 'Problemas gastrointestinais', icone: iconeGastrointestinais },
  { id: 'ansiedade', nome: 'Ansiedade / depressão', icone: iconeAnsiedade },
  { id: 'glaucoma', nome: 'Glaucoma', icone: iconeGlaucoma },
  { id: 'gestacao', nome: 'Gestação', icone: iconeGestacao },
  { id: 'outras', nome: 'Outras condições', icone: iconeOutras },
];

const marcadas = ref<string[]>([]);

function voltar() {
  router.back();
}

// Quem não quer responder vai direto para a biblioteca escolher a própria aula.
// Quem pula as perguntas ainda precisa criar a conta (AUTH-01).
function pular() {
  router.push('/criar-conta');
}

async function continuar() {
  if (editando.value) {
    await salvarCondicoes(marcadas.value);
    await router.push('/tabs/eu/editar');
    return;
  }

  await guardarSaude(marcadas.value);
  router.push('/onboarding/ayurveda');
}

onMounted(async () => {
  if (!editando.value) return;
  marcadas.value = await buscarCondicoes();
});
</script>

<style scoped>
.tela {
  --background: #fff;
}

/* Mesmo fundo dos outros passos: só o lado direito muda. */
.fundo {
  position: fixed;
  inset: 0;
  background: url('@/assets/fundo-perguntas.jpg') left center / cover no-repeat;
}

.layout {
  position: relative;
  display: flex;
  min-height: 100%;
}

.lateral {
  flex: none;
  width: 38%;
  max-width: 22rem;
}

.painel {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: calc(14px + var(--ion-safe-area-top, 0px)) 16px
    calc(16px + var(--ion-safe-area-bottom, 0px)) 20px;
}

.topo {
  display: flex;
  align-items: center;
  gap: 5px;
}

.voltar {
  display: flex;
  padding: 6px;
  background: none;
  border: 0;
  color: var(--life-texto);
  font-size: 1.35rem;
  cursor: pointer;
}

.pular {
  padding: 6px;
  background: none;
  border: 0;
  color: #2f6e94;
  font-size: 0.82rem;
  cursor: pointer;
}

.passos {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ponto {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #cddbe6;
}

.ponto.feito {
  background: var(--life-texto);
}

.passo-texto {
  margin: 12px 0 0;
  font-size: 0.55rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #6b8299;
}

.titulo {
  margin: 6px 0 0;
  font-family: var(--life-serif);
  font-size: clamp(1.35rem, 5.8vw, 2.1rem);
  font-weight: 600;
  line-height: 1.15;
  color: var(--life-texto);
}

.subtitulo {
  margin: 6px 0 12px;
  font-family: var(--life-serif);
  font-size: 0.65rem;
  line-height: 1.45;
  color: #46617d;
}

/* --- Lista de condições, com chave liga/desliga --- */

.condicoes {
  margin: 0;
  padding: 0;
  list-style: none;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.condicoes li {
  flex: 1 1 auto;
  /* min-width: 0 impede que um nome comprido alargue o cartão além da tela. */
  min-width: 0;
  max-height: 64px;
  display: flex;
}

.condicao {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 9px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 16px;
  box-shadow: 0 3px 12px rgba(20, 48, 79, 0.07);
  cursor: pointer;
}

.condicao.marcada {
  background: rgba(255, 255, 255, 0.95);
}

.icone {
  width: 17px;
  height: 17px;
  object-fit: contain;
  flex: none;
}

.nome {
  flex: 1;
  min-width: 0;
  font-family: var(--life-serif);
  font-size: 0.64rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--life-texto);
}

.marca-real {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.chave {
  flex: none;
  width: 30px;
  height: 17px;
  display: flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: #d4dfe8;
  transition: background 0.15s ease;
}

.bolinha {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(20, 48, 79, 0.3);
  transition: transform 0.15s ease;
}

.condicao.marcada .chave {
  background: var(--life-texto);
}

.condicao.marcada .bolinha {
  transform: translateX(13px);
}

.marca-real:focus-visible ~ .chave {
  outline: 2px solid var(--life-azul-claro);
  outline-offset: 2px;
}

.aviso {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: 10px 0 0;
  padding: 9px 11px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 14px;
  font-size: 0.66rem;
  line-height: 1.45;
  color: #46617d;
}

.icone-aviso {
  width: 16px;
  height: 16px;
  flex: none;
  object-fit: contain;
}

.continuar {
  margin: 12px 0 0;
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 13px;
  font-family: var(--life-serif);
  font-size: 0.95rem;
  font-weight: 500;
  color: #fff;
  background: var(--life-texto);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}

.continuar:active {
  background: #0f2540;
}

@media (min-width: 40rem) {
  .lateral {
    width: 40%;
  }

  .painel {
    padding: 40px 48px;
  }

  .pular,
  .subtitulo,
  .nome {
    font-size: 1rem;
  }

  .passo-texto {
    font-size: 0.68rem;
  }

  .icone {
    width: 26px;
    height: 26px;
  }

  .condicao {
    gap: 16px;
    padding: 12px 16px;
  }

  .aviso {
    font-size: 0.8rem;
  }

  .continuar {
    font-size: 1.05rem;
    padding: 16px;
  }
}

/*
 * No celular a arte nao divide a linha com o formulario.
 *
 * A moldura do cadastro reservava 38 a 41% da largura para a arte em
 * qualquer tela. Num iPhone 13 (390px) isso deixava 202px para o conteudo, e
 * como o Ionic herda `overflow-wrap: break-word`, as palavras partiam ao meio
 * em vez de so apertar: "Basic/o", "Experi/ente". Abaixo de 1024px a moldura
 * empilha — a arte vira faixa no topo, mostrando a marca e a frase, e o
 * formulario vem abaixo em largura inteira, sobre superficie propria para o
 * texto nao disputar leitura com a foto.
 *
 * Os 34vh da faixa seguem a arte, nao um palpite: a frase termina a 34,7% da
 * altura da imagem, e como a proporcao dela (0,57) e proxima a de um celular,
 * `cover` deixa esse ponto perto de 34vh em telas de 0,46 a 0,57.
 */
@media (max-width: 1023.98px) {
  .layout {
    flex-direction: column;
  }

  .lateral {
    width: auto;
    max-width: none;
    height: 34vh;
    min-height: 180px;
  }

  .painel {
    background: rgba(247, 244, 238, 0.93);
    border-radius: var(--life-raio) var(--life-raio) 0 0;
  }
}
</style>
