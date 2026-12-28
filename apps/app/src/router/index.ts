import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import TabsPage from '../views/TabsPage.vue';
import { modo } from '@/servicos/modo';
import { carregarSessaoSalva, estaLogado, sessao } from '@/servicos/sessao';
import { destinoDaAbertura, rotaBloqueada, rotasDaGestao } from '@/gestao/rotas';

// Abas vazias da Fase 0. As telas reais chegam nas Fases 4 e 5.

const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/WelcomePage.vue') },
  { path: '/login', component: () => import('@/views/LoginPage.vue') },
  { path: '/onboarding', component: () => import('@/views/OnboardingPage.vue') },
  { path: '/onboarding/relacao', component: () => import('@/views/RelacaoYogaPage.vue') },
  {
    // ONB-03 — o consentimento vem antes das condições, em tela própria.
    path: '/onboarding/consentimento-saude',
    component: () => import('@/views/ConsentimentoDeSaudePage.vue'),
  },
  { path: '/onboarding/saude', component: () => import('@/views/SaudePage.vue') },
  { path: '/onboarding/ayurveda', component: () => import('@/views/AyurvedaPage.vue') },
  { path: '/onboarding/preferencias', component: () => import('@/views/PreferenciasPage.vue') },
  { path: '/onboarding/alergias', component: () => import('@/views/AlergiasPage.vue') },
  { path: '/onboarding/resumo', component: () => import('@/views/ResumoDoPerfilPage.vue') },
  { path: '/criar-conta', component: () => import('@/views/CriarContaPage.vue') },
  { path: '/verificar-email', component: () => import('@/views/VerificarEmailPage.vue') },
  { path: '/redefinir-senha', component: () => import('@/views/RecuperarSenhaPage.vue') },
  { path: '/esqueci-senha', component: () => import('@/views/RecuperarSenhaPage.vue') },
  { path: '/politica-de-privacidade', component: () => import('@/views/PoliticaPage.vue') },
  {
    path: '/tabs/',
    component: TabsPage,
    meta: { conta: true },
    children: [
      { path: '', redirect: '/tabs/hoje' },
      { path: 'hoje', component: () => import('@/views/AreaDoClientePage.vue') },
      { path: 'praticar', component: () => import('@/views/PraticarPage.vue') },
      { path: 'praticar/:id', component: () => import('@/views/AulaPage.vue') },
      { path: 'praticar/:id/feedback', component: () => import('@/views/FeedbackPage.vue') },
      { path: 'aprender', component: () => import('@/views/AprenderPage.vue') },
      { path: 'aprender/cursos', component: () => import('@/views/CursosPage.vue') },
      { path: 'aprender/curso/:id', component: () => import('@/views/CursoPage.vue') },
      {
        // Nomeada porque a tela reage à troca do `:id` para ir à próxima aula
        // sem remontar, e precisa saber se a rota ativa ainda é a dela — o
        // Ionic mantém as páginas anteriores montadas na pilha.
        path: 'aprender/aula/:id',
        name: 'aula-de-curso',
        component: () => import('@/views/AulaDeCursoPage.vue'),
      },
      { path: 'ayurveda', component: () => import('@/views/AyurvedaHojePage.vue') },
      { path: 'ayurveda/orientacao/:id', component: () => import('@/views/OrientacaoPage.vue') },
      { path: 'ayurveda/meu', component: () => import('@/views/MeuAyurvedaPage.vue') },
      { path: 'ayurveda/semanal', component: () => import('@/views/CheckinSemanalPage.vue') },
      { path: 'cozinha', component: () => import('@/views/CozinhaPage.vue') },
      { path: 'cozinha/receitas', component: () => import('@/views/ReceitasPage.vue') },
      { path: 'cozinha/receita/:id', component: () => import('@/views/ReceitaPage.vue') },
      { path: 'cozinha/ensinos', component: () => import('@/views/EnsinosPage.vue') },
      { path: 'cozinha/ensino/:id', component: () => import('@/views/EnsinoPage.vue') },
      { path: 'eu/progresso', component: () => import('@/views/MeuProgressoPage.vue') },
      { path: 'eu/privacidade', component: () => import('@/views/PrivacidadePage.vue') },
      { path: 'eu/anotacoes', component: () => import('@/views/AnotacoesPage.vue') },
      {
        path: 'eu/jornada',
        component: () => import('@/views/MinhaJornadaPage.vue'),
      },
      { path: 'eu/receitas', component: () => import('@/views/MinhasReceitasPage.vue') },
      { path: 'eu/editar', component: () => import('@/views/EditarPerfilPage.vue') },
      { path: 'eu/configuracoes', component: () => import('@/views/ConfiguracoesPage.vue') },
      { path: 'eu', component: () => import('@/views/PerfilPage.vue') },
    ],
  },
  ...rotasDaGestao,
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

/** Telas marcadas com `meta.conta` só abrem para quem está logado. */
router.beforeEach(async (para) => {
  await carregarSessaoSalva();

  if (para.meta.conta && !estaLogado()) return '/login';

  /*
   * A área de gestão não abre para aluno (ADM-01), e os pesos do motor só
   * para admin (ADM-08). Isto esconde a porta; quem tranca é a API, que lê o
   * papel do banco a cada pedido — o papel guardado aqui está no aparelho de
   * quem pode editá-lo.
   */
  const desvio = rotaBloqueada(para.meta, sessao.value?.usuario.papel);
  if (desvio) return desvio;

  // Quem já entrou não precisa ver de novo a tela de boas-vindas nem o login.
  // O destino depende do papel e do modo guardado: quem é da equipe reabre o
  // app onde estava trabalhando, e não na Home do aluno.
  if ((para.path === '/' || para.path === '/login') && estaLogado()) {
    return destinoDaAbertura(sessao.value?.usuario.papel, modo.value);
  }

  return true;
});

export default router;
