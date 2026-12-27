<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tela">
      <div class="conteudo">
        <p class="papel">{{ NOME_DO_PAPEL[papel ?? ''] ?? 'Equipe' }}</p>
        <h1 class="titulo">Área do Professor</h1>
        <p class="quem">{{ usuario?.nome }}</p>

        <ul class="atalhos">
          <li v-for="atalho in atalhos" :key="atalho.id">
            <button
              type="button"
              class="atalho"
              :data-atalho="atalho.id"
              @click="router.push(atalho.rota)"
            >
              <span>
                <strong>{{ atalho.nome }}</strong>
                <small>{{ atalho.detalhe }}</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="seta" />
            </button>
          </li>
        </ul>

        <button type="button" class="link" data-ver-como-aluno @click="verComoAluno">
          Ver como aluno
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronForwardOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { buscarPerfilCompleto } from '@/servicos/eu';
import { alternarModo } from '@/servicos/modo';
import { sessao } from '@/servicos/sessao';
import { podeAbrirPesos } from '../rotas';

const router = useRouter();
const usuario = computed(() => sessao.value?.usuario);
const papel = computed(() => usuario.value?.papel);

const NOME_DO_PAPEL: Record<string, string> = {
  PROFESSOR: 'Professor',
  MASTER: 'Professor master',
  ADMIN: 'Administração',
};

/**
 * As seções da gestão, na ordem em que a equipe trabalha: primeiro o que se
 * cataloga, depois o que se revisa, por último o que se observa.
 *
 * As rotas das tarefas seguintes ainda não existem — até lá estes atalhos
 * não levam a lugar nenhum, e é assim de propósito: a porta vem antes das
 * salas.
 */
const atalhos = computed(() => {
  const lista = [
    {
      id: 'praticas',
      nome: 'Práticas',
      detalhe: 'As aulas que você cadastrou',
      rota: '/gestao/praticas',
    },
    { id: 'trilhas', nome: 'Trilhas', detalhe: 'A ordem das aulas', rota: '/gestao/trilhas' },
    { id: 'cursos', nome: 'Cursos', detalhe: 'As aulas de conhecimento', rota: '/gestao/cursos' },
    {
      id: 'receitas',
      nome: 'Receitas',
      detalhe: 'O que vai para a Cozinha',
      rota: '/gestao/receitas',
    },
    {
      id: 'orientacoes',
      nome: 'Ayurveda',
      detalhe: 'Orientações e dicas do dia',
      rota: '/gestao/orientacoes',
    },
    {
      id: 'revisao',
      nome: 'Aguardando revisão',
      detalhe: 'O que espera aprovação',
      rota: '/gestao/revisao',
    },
    { id: 'alunos', nome: 'Alunos', detalhe: 'Quem está praticando', rota: '/gestao/alunos' },
    {
      id: 'metricas',
      nome: 'Métricas',
      detalhe: 'Números agregados, nunca de uma pessoa',
      rota: '/gestao/metricas',
    },
    {
      id: 'cozinha',
      nome: 'Cozinha',
      detalhe: 'Categorias e objetivos das receitas',
      rota: '/gestao/cozinha',
    },
  ];

  // ADM-08: mudar um peso muda a recomendação de todo mundo.
  if (podeAbrirPesos(papel.value)) {
    lista.push({
      id: 'motor',
      nome: 'Pesos do motor',
      detalhe: 'Como a recomendação decide',
      rota: '/gestao/motor',
    });
  }

  return lista;
});

/**
 * O Modo Aluno e o app de verdade: quem nunca respondeu o cadastro vai
 * para o cadastro. O perfil e buscado na hora porque a professora pode ter
 * respondido numa visita anterior.
 */
async function verComoAluno() {
  let fezOnboarding = true;
  try {
    const perfil = await buscarPerfilCompleto();
    fezOnboarding = Boolean(perfil.objetivoPrincipal);
  } catch {
    // Sem resposta da API nao da para afirmar que falta onboarding; mandar
    // ao cadastro quem ja o fez seria pior do que mandar a Home.
  }

  await router.push(await alternarModo({ fezOnboarding }));
}
</script>

<style scoped>
.tela {
  --background: var(--life-fundo);
}

.conteudo {
  box-sizing: border-box;
  width: 100%;
  max-width: var(--life-largura-conteudo);
  margin: 0 auto;
  padding: calc(22px + var(--ion-safe-area-top, 0px)) 18px
    calc(24px + var(--ion-safe-area-bottom, 0px));
}

.papel {
  margin: 0;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--life-texto-suave);
}

.titulo {
  margin: 4px 0 2px;
  font-family: var(--life-serif);
  font-size: 1.7rem;
  color: var(--life-texto);
}

.quem {
  margin: 0;
  font-size: 0.9rem;
  color: var(--life-texto-medio);
}

.atalhos {
  display: flex;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  margin: 22px 0 18px;
  padding: 0;
  list-style: none;
}

.atalho {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: var(--life-cartao);
  border: 0;
  border-radius: var(--life-raio);
  color: var(--life-azul-profundo);
  text-align: left;
  cursor: pointer;
}

.atalho span {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.atalho strong {
  font-size: 0.95rem;
  color: var(--life-texto);
}

.atalho small {
  font-size: 0.8rem;
  color: var(--life-texto-suave);
}

.seta {
  flex: none;
  font-size: 1.1rem;
  color: var(--life-texto-suave);
}

.link {
  padding: 0;
  background: none;
  border: 0;
  color: var(--life-azul);
  font-size: 0.88rem;
  text-decoration: underline;
  cursor: pointer;
}
</style>
