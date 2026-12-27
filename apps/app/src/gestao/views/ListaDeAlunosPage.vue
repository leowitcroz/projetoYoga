<template>
  <MolduraDaGestao titulo="Alunos" :subtitulo="SUBTITULO">
    <p v-if="carregando" class="gestao-vazio">Carregando…</p>
    <p v-else-if="erro" class="gestao-erro">{{ erro }}</p>
    <ListaOuTabela
      v-else
      :colunas="COLUNAS"
      :linhas="linhas"
      vazio="Nenhum aluno inscrito ainda."
    />
  </MolduraDaGestao>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import ListaOuTabela, { type ColunaDaLista } from '../componentes/ListaOuTabela.vue';
import MolduraDaGestao from '../componentes/MolduraDaGestao.vue';
import { usarLista } from '../carregamento';
import { listarAlunos, type AlunoNaLista } from '../servicos/alunos';

/**
 * ADM-10 — a lista de alunos, sem nada de saúde.
 *
 * O que a equipe vê é quem é a pessoa e quanto ela praticou. Dosha, estado
 * do dia e qualquer coisa que a pessoa tenha contado sobre o corpo dela
 * ficam fora: não vêm no `AlunoNaLista`, não vêm no endpoint do painel, e
 * `listas.spec.ts` afirma que nenhuma dessas palavras chega à tela.
 *
 * Esta é a única lista da gestão sem ficha: não há tela de aluno para abrir,
 * e é de propósito.
 */
const SUBTITULO =
  'Quem usa o app. Nada de saúde aparece aqui: esses dados são da pessoa, e nenhum perfil da equipe tem acesso a eles.';

const COLUNAS: ColunaDaLista[] = [
  { chave: 'nome', rotulo: 'Aluno', principal: true },
  { chave: 'email', rotulo: 'E-mail' },
  { chave: 'cadastro', rotulo: 'Cadastro' },
  { chave: 'inscritoEm', rotulo: 'Inscrito em' },
  { chave: 'praticas', rotulo: 'Práticas' },
];

const { itens, carregando, erro } = usarLista<AlunoNaLista>(listarAlunos);

const linhas = computed(() =>
  itens.value.map((aluno) => ({
    id: aluno.id,
    nome: aluno.nome,
    email: aluno.email,
    cadastro: aluno.emailConfirmado ? 'Confirmado' : 'Por confirmar',
    inscritoEm: new Date(aluno.criadoEm).toLocaleDateString('pt-BR'),
    praticas: aluno.praticas,
  })),
);
</script>
