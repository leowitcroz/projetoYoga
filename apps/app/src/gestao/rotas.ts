import type { RouteRecordRaw } from 'vue-router';

/**
 * A área de gestão: onde professor, master e admin trabalham (F6.5.1).
 *
 * Fica **fora das abas**, de propósito. Uma sétima aba que o aluno nunca vê
 * apertaria a barra para todo mundo, e a gestão tem profundidade (lista →
 * ficha) que a barra de abas não serve bem.
 *
 * As três funções daqui respondem perguntas de navegação, não de permissão:
 * o papel que elas leem vem do aparelho, e quem tem o aparelho pode editá-lo.
 * **Quem decide o que cada pessoa pode é a API**, que lê o papel do banco a
 * cada pedido (`PapeisGuard`). Aqui a gente só evita mostrar porta que não
 * abre.
 */
const PAPEIS_DA_GESTAO = ['PROFESSOR', 'MASTER', 'ADMIN'];

export function podeAbrirGestao(papel?: string): boolean {
  return papel !== undefined && PAPEIS_DA_GESTAO.includes(papel);
}

/** ADM-08: mudar um peso muda a recomendação de todo mundo. Só admin. */
export function podeAbrirPesos(papel?: string): boolean {
  return papel === 'ADMIN';
}

/**
 * ADM-06: quem aprova e devolve é o master. O professor envia e espera.
 *
 * O painel antigo mostrava os dois botões para qualquer um que abrisse a
 * fila e deixava a API recusar. Funcionava, mas a professora via dois botões
 * que nunca iam dar certo — e descobria isso depois de apertar.
 */
export function podeRevisar(papel?: string): boolean {
  return papel === 'MASTER' || papel === 'ADMIN';
}

export function destinoDepoisDoLogin(papel?: string): string {
  return podeAbrirGestao(papel) ? '/gestao' : '/tabs/hoje';
}

export const rotasDaGestao: RouteRecordRaw[] = [
  {
    path: '/gestao',
    component: () => import('./views/GestaoInicioPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/praticas',
    component: () => import('./views/ListaDePraticasPage.vue'),
    meta: { conta: true, gestao: true },
  },
  // A rota literal vem antes da com parametro: sem isto, `/gestao/praticas/nova`
  // casaria com `:id` e a ficha abriria tentando buscar uma pratica chamada
  // "nova".
  {
    path: '/gestao/praticas/nova',
    component: () => import('./views/FichaDaPraticaPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/praticas/:id',
    component: () => import('./views/FichaDaPraticaPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/trilhas',
    component: () => import('./views/ListaDeTrilhasPage.vue'),
    meta: { conta: true, gestao: true },
  },
  // A rota literal vem antes da com parametro, pelo mesmo motivo das praticas.
  {
    path: '/gestao/trilhas/nova',
    component: () => import('./views/FichaDaTrilhaPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/trilhas/:id',
    component: () => import('./views/FichaDaTrilhaPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/cursos',
    component: () => import('./views/ListaDeCursosPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/cursos/novo',
    component: () => import('./views/FichaDoCursoPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/cursos/:id',
    component: () => import('./views/FichaDoCursoPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/receitas',
    component: () => import('./views/ListaDeReceitasPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/receitas/nova',
    component: () => import('./views/FichaDaReceitaPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/receitas/:id',
    component: () => import('./views/FichaDaReceitaPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/orientacoes',
    component: () => import('./views/ListaDeOrientacoesPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/orientacoes/nova',
    component: () => import('./views/FichaDaOrientacaoPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/orientacoes/:id',
    component: () => import('./views/FichaDaOrientacaoPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/alunos',
    component: () => import('./views/ListaDeAlunosPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/cozinha',
    component: () => import('./views/CozinhaDaGestaoPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/metricas',
    component: () => import('./views/MetricasPage.vue'),
    meta: { conta: true, gestao: true },
  },
  {
    path: '/gestao/revisao',
    component: () => import('./views/FilaDeRevisaoPage.vue'),
    meta: { conta: true, gestao: true },
  },
];
