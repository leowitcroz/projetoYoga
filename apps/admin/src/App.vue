<template>
  <!-- Fora da sessão, a tela de login ocupa tudo. -->
  <router-view v-if="!sessao" />

  <div v-else class="painel">
    <aside class="menu">
      <p class="marca">LIFE · Painel</p>

      <nav>
        <router-link to="/">Início</router-link>
        <router-link to="/conteudos">Práticas</router-link>
        <router-link to="/trilhas">Trilhas</router-link>
        <router-link to="/cursos">Cursos</router-link>
        <router-link to="/receitas">Receitas</router-link>
        <router-link to="/orientacoes">Ayurveda</router-link>
        <router-link to="/revisao">Aguardando revisão</router-link>
        <router-link to="/alunos">Alunos</router-link>
        <router-link to="/metricas">Métricas</router-link>
        <router-link to="/cozinha">Cozinha</router-link>
        <!-- Mudar um peso muda a recomendação de todo mundo: só admin (ADM-08). -->
        <router-link v-if="ehAdmin" to="/motor">Pesos do motor</router-link>
      </nav>

      <div class="rodape">
        <p class="quem">{{ sessao.usuario.nome }}</p>
        <p class="papel">{{ NOME_DO_PAPEL[sessao.usuario.papel ?? ''] ?? 'Equipe' }}</p>
        <button type="button" class="sair" @click="sair">Sair</button>
      </div>
    </aside>

    <main class="conteudo">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { limparSessao, sessao } from './servicos/api.js';

const ehAdmin = computed(() => sessao.value?.usuario.papel === 'ADMIN');

const NOME_DO_PAPEL: Record<string, string> = {
  PROFESSOR: 'Professor',
  MASTER: 'Professor master',
  ADMIN: 'Administração',
};

const router = useRouter();

async function sair() {
  limparSessao();
  await router.replace('/entrar');
}
</script>

<style scoped>
.painel {
  display: grid;
  grid-template-columns: 232px 1fr;
  min-height: 100vh;
}

.menu {
  display: flex;
  flex-direction: column;
  padding: 22px 18px;
  background: var(--azul-profundo);
  color: #fff;
}

.marca {
  margin: 0 0 24px;
  font-size: 0.95rem;
  font-weight: 600;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

nav a {
  padding: 9px 11px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.88rem;
  text-decoration: none;
}

nav a:hover {
  background: rgba(255, 255, 255, 0.08);
}

nav a.router-link-active {
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}

.rodape {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.papel {
  margin: 0 0 8px;
  font-size: 0.74rem;
  color: rgba(255, 255, 255, 0.52);
}

.quem {
  margin: 0 0 2px;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.72);
}

.sair {
  padding: 0;
  background: none;
  border: 0;
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.82rem;
  cursor: pointer;
  text-decoration: underline;
}

.conteudo {
  padding: 28px 32px;
  background: var(--fundo);
  overflow-x: auto;
}

@media (max-width: 720px) {
  .painel {
    grid-template-columns: 1fr;
  }
}
</style>
