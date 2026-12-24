<template>
  <section>
    <header class="topo">
      <div>
        <h1 class="titulo">Cursos</h1>
        <p class="subtitulo">
          Cada curso passa pelo master antes de aparecer na aba Aprender dos alunos.
        </p>
      </div>
      <router-link to="/cursos/novo" class="botao">Novo curso</router-link>
    </header>

    <p v-if="carregando" class="recado">Carregando...</p>
    <p v-else-if="erro" class="recado">{{ erro }}</p>
    <p v-else-if="cursos.length === 0" class="recado">
      Nenhum curso cadastrado ainda. Comece pelo primeiro.
    </p>

    <table v-else class="tabela">
      <thead>
        <tr>
          <th>Curso</th>
          <th>Aulas</th>
          <th>Situação</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="curso in cursos" :key="curso.id">
          <td>
            <strong>{{ curso.titulo }}</strong>
            <span class="detalhe">
              {{ curso.tema }} · nível {{ curso.nivel }}
              <template v-if="curso.autor"> · {{ curso.autor.nome }}</template>
            </span>
            <span v-if="curso.temEdicaoPendente" class="detalhe">
              Há uma edição esperando revisão; a versão no ar continua a anterior.
            </span>
            <span v-if="curso.comentarioRevisao" class="devolucao">
              Devolvido: {{ curso.comentarioRevisao }}
            </span>
          </td>
          <td>{{ curso.aulas }}</td>
          <td>
            <span class="marca" :class="curso.status.toLowerCase()">
              {{ NOME_DO_STATUS[curso.status] }}
            </span>
          </td>
          <td class="acoes">
            <router-link :to="`/cursos/${curso.id}`" class="link">Abrir</router-link>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { NOME_DO_STATUS } from '../servicos/conteudos.js';
import { listarCursos, type CursoNaLista } from '../servicos/cursos.js';

const cursos = ref<CursoNaLista[]>([]);
const carregando = ref(true);
const erro = ref('');

onMounted(async () => {
  try {
    cursos.value = await listarCursos();
  } catch (falha) {
    erro.value = falha instanceof Error ? falha.message : 'Não foi possível carregar os cursos';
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

.botao {
  padding: 10px 16px;
  border-radius: 8px;
  background: #0e3050;
  color: #fff;
  font-size: 0.9rem;
  text-decoration: none;
}

.recado {
  color: #5a6b7b;
}

.tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}

.tabela th,
.tabela td {
  padding: 10px 8px;
  border-bottom: 1px solid #e6ebf0;
  text-align: left;
  vertical-align: top;
}

.detalhe {
  display: block;
  color: #5a6b7b;
  font-size: 0.84rem;
}

.devolucao {
  display: block;
  color: #a33;
  font-size: 0.84rem;
}

.marca {
  padding: 3px 9px;
  border-radius: 999px;
  background: #eef2f6;
  font-size: 0.8rem;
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

.acoes {
  text-align: right;
}

.link {
  color: #0e3050;
}
</style>
