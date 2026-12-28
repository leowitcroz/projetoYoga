import type { RouteRecordRaw } from 'vue-router';

/**
 * O que cada rota declara sobre si.
 *
 * Sem isto, `RouteMeta` é uma interface vazia e `para.meta.gestao` é `any`
 * no guard — um erro de digitação na chave passaria sem ninguém ver, e a
 * rota ficaria destrancada em silêncio.
 */
declare module 'vue-router' {
  interface RouteMeta {
    /** Só abre para quem está logado. */
    conta?: boolean;
    /** Faz parte da área de gestão (ADM-01). */
    gestao?: boolean;
    /** Mexe nos pesos do motor: só admin (ADM-08). */
    pesos?: boolean;
  }
}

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

/**
 * Para onde mandar quem bateu numa rota que não é dele, ou `null` se pode
 * entrar.
 *
 * Esconder o atalho no menu não basta: quem digita o endereço entraria na
 * tela de pesos, mexeria nos campos e só descobriria no 403 da API. Uma tela
 * cheia de campos editáveis diz "pode mexer" mesmo quando não pode.
 *
 * Quem tranca de verdade continua sendo a API: o papel que esta função lê
 * veio do aparelho de quem pode editá-lo.
 */
export function rotaBloqueada(
  meta: { gestao?: boolean; pesos?: boolean },
  papel?: string,
): string | null {
  if (meta.gestao && !podeAbrirGestao(papel)) return '/tabs/hoje';
  if (meta.pesos && !podeAbrirPesos(papel)) return '/gestao';
  return null;
}

/**
 * Para onde abrir o app quem já está logado.
 *
 * Reabrir não é entrar de novo: a pessoa da equipe que fechou o app no meio
 * do trabalho volta para onde estava trabalhando. Antes, a rota inicial `/`
 * mandava todo mundo para a Home do aluno — regra de quando conta de equipe
 * nem entrava aqui —, e a professora que não fez onboarding caía numa Home
 * sem nada e tinha de ir em Eu → Área do Professor a cada abertura.
 *
 * O modo vem de fora de propósito: quem o guarda é `servicos/modo.ts`, e este
 * arquivo responde só perguntas de navegação.
 */
export function destinoDaAbertura(papel?: string, modo: 'gestao' | 'aluno' = 'gestao'): string {
  if (!podeAbrirGestao(papel)) return '/tabs/hoje';
  return modo === 'aluno' ? '/tabs/hoje' : '/gestao';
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
  // ADM-08: so admin. A guarda de verdade e a API, a cada pedido.
  {
    path: '/gestao/motor',
    component: () => import('./views/PesosDoMotorPage.vue'),
    meta: { conta: true, gestao: true, pesos: true },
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
