<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <button type="button" class="voltar" @click="router.back()">
          <ion-icon :icon="chevronBackOutline" />
          Eu
        </button>

        <h1 class="titulo">Configurações</h1>
        <p class="subtitulo">Como e quando o app fala com você.</p>

        <!-- NOT-01: lembretes locais. Quem dispara e o aparelho; o servidor so
             guarda a escolha, para ela sobreviver a troca de celular. -->
        <section class="acao">
          <h2 class="acao-titulo">Lembretes de prática</h2>
          <p class="acao-texto">
            Um aviso no horário que você escolher, nos dias que marcar. É um convite para voltar ao
            tapete — não uma cobrança.
          </p>

          <label class="interruptor">
            <input
              type="checkbox"
              data-campo="lembretes"
              :checked="lembretes.ativo"
              :disabled="ocupado"
              @change="alternarLembretes"
            />
            <span>Quero receber lembretes</span>
          </label>

          <p v-if="semPermissao" class="aviso" data-aviso="permissao">
            O sistema não autorizou as notificações do LIFE. Para ligar, abra as configurações do
            aparelho, vá em Aplicativos, LIFE › notificações e permita.
          </p>

          <div class="campo">
            <label class="rotulo" for="hora-do-lembrete">Horário</label>
            <input
              id="hora-do-lembrete"
              type="time"
              class="hora"
              data-campo="hora"
              :value="lembretes.hora"
              :disabled="ocupado"
              @change="trocarHora"
            />
          </div>

          <div class="campo">
            <span class="rotulo">Dias</span>
            <ul class="dias">
              <li v-for="dia in DIAS" :key="dia.numero">
                <button
                  type="button"
                  class="dia"
                  :class="{ marcado: lembretes.dias.includes(dia.numero) }"
                  :data-dia="dia.numero"
                  :disabled="ocupado"
                  @click="alternarDia(dia.numero)"
                >
                  {{ dia.sigla }}
                </button>
              </li>
            </ul>
          </div>

          <p v-if="erro" class="erro">{{ erro }}</p>
        </section>

        <button type="button" class="sair" data-acao="sair" @click="encerrar">Sair da conta</button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBackOutline } from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { sair } from '@/servicos/conta';
import { buscarPerfilCompleto, salvarPerfil } from '@/servicos/eu';
import {
  agendarLembretes,
  lembretesSugeridos,
  sincronizarLembretes,
  type Lembretes,
} from '@/servicos/lembretes';

/** Segunda a domingo, como no resto do app (1 = segunda). */
const DIAS = [
  { numero: 1, sigla: 'Seg' },
  { numero: 2, sigla: 'Ter' },
  { numero: 3, sigla: 'Qua' },
  { numero: 4, sigla: 'Qui' },
  { numero: 5, sigla: 'Sex' },
  { numero: 6, sigla: 'Sáb' },
  { numero: 7, sigla: 'Dom' },
];

const router = useRouter();

const lembretes = ref<Lembretes>({ ativo: false, hora: '07:00', dias: [1, 3, 5] });
const ocupado = ref(false);
const semPermissao = ref(false);
const erro = ref('');

onMounted(async () => {
  try {
    const perfil = await buscarPerfilCompleto();
    // A escolha já feita vence a sugestão; quem nunca mexeu vê o que contou
    // no cadastro (turno preferido e meta semanal).
    lembretes.value = perfil.lembretes ?? lembretesSugeridos(perfil);

    /*
     * A escolha viaja no perfil; o agendamento, não.
     *
     * Quem troca de celular chega aqui com o interruptor ligado e nada marcado
     * no sistema do aparelho novo. Sincronizar remarca o que ela já escolheu —
     * e, quando este aparelho ainda não autorizou, a tela diz isso em vez de
     * mostrar um interruptor ligado prometendo um aviso que não vem.
     */
    if (perfil.lembretes) {
      semPermissao.value = (await sincronizarLembretes(perfil.lembretes)) === 'sem-permissao';
    }
  } catch {
    erro.value = 'Não foi possível ler as suas preferências agora.';
  }
});

function alternarLembretes(evento: Event): void {
  const ativo = (evento.target as HTMLInputElement).checked;
  void aplicar({ ...lembretes.value, ativo });
}

function trocarHora(evento: Event): void {
  const hora = (evento.target as HTMLInputElement).value;
  if (!hora) return;
  void aplicar({ ...lembretes.value, hora });
}

function alternarDia(dia: number): void {
  const dias = lembretes.value.dias.includes(dia)
    ? lembretes.value.dias.filter((marcado) => marcado !== dia)
    : [...lembretes.value.dias, dia].sort((a, b) => a - b);
  void aplicar({ ...lembretes.value, dias });
}

/**
 * Põe o aparelho e o perfil em dia com a escolha nova.
 *
 * O aparelho vem primeiro: recusada a permissão, o interruptor volta ao lugar
 * e nada é gravado como "ligado" — um botão ligado que não avisa é uma
 * promessa que o app não cumpre.
 */
async function aplicar(nova: Lembretes): Promise<void> {
  const anterior = lembretes.value;
  // A tela acompanha o dedo na hora, e volta atrás se o sistema recusar: é o
  // que faz o interruptor desmarcar sozinho em vez de ficar ligado mentindo.
  lembretes.value = nova;
  ocupado.value = true;
  erro.value = '';

  try {
    const resultado = await agendarLembretes(nova);
    if (resultado === 'sem-permissao') {
      semPermissao.value = true;
      lembretes.value = { ...nova, ativo: false };
      return;
    }

    semPermissao.value = false;
    await salvarPerfil({ lembretes: nova });
  } catch {
    erro.value = 'Não foi possível salvar agora. Tente de novo.';
    lembretes.value = anterior;
  } finally {
    ocupado.value = false;
  }
}

async function encerrar(): Promise<void> {
  await sair();
  await router.replace('/');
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
  margin: 0 0 14px;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--life-cinza-texto);
}

.interruptor {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.92rem;
  color: var(--life-azul);
}

.interruptor input {
  width: 20px;
  height: 20px;
  accent-color: var(--life-verde);
}

.campo {
  margin-top: 14px;
}

.rotulo {
  display: block;
  margin-bottom: 6px;
  font-size: 0.8rem;
  color: var(--life-cinza-texto);
}

.hora {
  padding: 9px 12px;
  border: 1px solid rgba(14, 48, 80, 0.15);
  border-radius: 10px;
  font-size: 0.95rem;
  color: var(--life-azul);
  background: #fff;
}

.dias {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.dia {
  min-width: 44px;
  padding: 8px 6px;
  border: 1px solid rgba(14, 48, 80, 0.15);
  border-radius: 10px;
  background: #fff;
  font-size: 0.82rem;
  color: var(--life-azul);
  cursor: pointer;
}

.dia.marcado {
  border-color: var(--life-verde);
  background: #eaf4ec;
  color: var(--life-verde-texto);
  font-weight: 600;
}

.aviso {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fdf3e3;
  font-size: 0.85rem;
  line-height: 1.5;
  color: #7a5200;
}

.erro {
  margin: 12px 0 0;
  font-size: 0.85rem;
  color: #a33;
}

.sair {
  width: 100%;
  padding: 12px;
  border: 1px solid rgba(14, 48, 80, 0.15);
  border-radius: 12px;
  background: #fff;
  font-size: 0.95rem;
  color: var(--life-azul);
  cursor: pointer;
}
</style>
