import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Testes de componente do onboarding (F4.16).
 *
 * Checam o que o requisito fixa — a escala do ONB-02, a caixa desmarcada do
 * ONB-03, a estimativa sem porcentagem do ONB-05 — e não a aparência. Uma
 * falha aqui é achado sobre a tela, não sobre o teste.
 */

const push = vi.fn();
const back = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push, back }),
  // A tela do passo 4 lê a rota para saber se está refazendo a avaliação
  // (AYV-04). No cadastro, a consulta vem vazia.
  useRoute: () => ({ query: {} }),
}));

import OnboardingPage from './OnboardingPage.vue';
import RelacaoYogaPage from './RelacaoYogaPage.vue';
import ConsentimentoDeSaudePage from './ConsentimentoDeSaudePage.vue';
import AyurvedaPage from './AyurvedaPage.vue';
import { limparRespostas, respostas } from '@/servicos/respostas';

const STUBS = {
  IonPage: { template: '<div><slot /></div>' },
  IonContent: { template: '<div><slot /></div>' },
  IonIcon: { template: '<i />' },
};

function montar(componente: Parameters<typeof mount>[0]) {
  return mount(componente, { global: { stubs: STUBS } });
}

describe('Onboarding', () => {
  beforeEach(async () => {
    push.mockClear();
    back.mockClear();
    localStorage.clear();
    await limparRespostas();
  });

  describe('ONB-01: objetivos', () => {
    it('exige um objetivo principal e aceita até dois secundários', async () => {
      const tela = montar(OnboardingPage);
      await flushPromises();

      const opcoes = tela.findAll('[data-objetivo]');
      // Quatro escolhas: o primeiro vira principal, os dois seguintes
      // secundários, e o quarto não entra — o requisito diz "até 2".
      for (const indice of [0, 1, 2, 3]) await opcoes[indice]?.trigger('click');
      await tela.find('[data-acao="continuar"]').trigger('click');
      await flushPromises();

      expect(respostas.onboarding.objetivoPrincipal).toBeDefined();
      expect(respostas.onboarding.objetivosSecundarios).toHaveLength(2);
    });

    it('não deixa seguir sem escolher nenhum objetivo', async () => {
      const tela = montar(OnboardingPage);
      await flushPromises();

      await tela.find('[data-acao="continuar"]').trigger('click');
      await flushPromises();

      expect(push).not.toHaveBeenCalled();
      expect(respostas.onboarding.objetivoPrincipal).toBeUndefined();
    });
  });

  describe('ONB-02: experiência por área', () => {
    it('a escala é Nunca/Básico/Regular/Experiente', async () => {
      const tela = montar(RelacaoYogaPage);
      await flushPromises();

      const niveis = tela.findAll('[data-nivel]').map((item) => item.attributes('data-nivel'));

      expect([...new Set(niveis)]).toEqual(['nunca', 'basico', 'regular', 'experiente']);
    });

    it('pergunta pelas sete áreas do requisito', async () => {
      const tela = montar(RelacaoYogaPage);
      await flushPromises();

      const areas = tela.findAll('[data-area]').map((item) => item.attributes('data-area'));

      expect(areas).toEqual([
        'asanas',
        'pranayama',
        'meditacao',
        'nidra',
        'kriyas',
        'filosofia',
        'ayurveda',
      ]);
    });

    it('guarda o nível de cada área separadamente', async () => {
      // Um nível só, replicado nas áreas, não é "experiência por área": o
      // filtro do MOT-04 recebe o mesmo teto em pranayama e em ásanas.
      const tela = montar(RelacaoYogaPage);
      await flushPromises();

      await tela.find('[data-area="asanas"] [data-nivel="regular"]').trigger('click');
      await tela.find('[data-area="pranayama"] [data-nivel="nunca"]').trigger('click');
      await tela.find('[data-acao="continuar"]').trigger('click');
      await flushPromises();

      expect(respostas.onboarding.experiencia).toEqual({
        asanas: 'regular',
        pranayama: 'nunca',
      });
    });
  });

  describe('ONB-03: consentimento de saúde', () => {
    it('a caixa de consentimento nasce desmarcada', async () => {
      const tela = montar(ConsentimentoDeSaudePage);
      await flushPromises();

      const caixa = tela.find<HTMLInputElement>('[data-campo="consentimento"]');
      expect(caixa.element.checked).toBe(false);
    });

    it('só deixa continuar depois de marcar', async () => {
      const tela = montar(ConsentimentoDeSaudePage);
      await flushPromises();

      expect(tela.find('[data-acao="continuar"]').attributes('disabled')).toBeDefined();

      await tela.find('[data-campo="consentimento"]').setValue(true);

      expect(tela.find('[data-acao="continuar"]').attributes('disabled')).toBeUndefined();
    });

    it('aceitar leva às condições e registra o consentimento', async () => {
      const tela = montar(ConsentimentoDeSaudePage);
      await flushPromises();

      await tela.find('[data-campo="consentimento"]').setValue(true);
      await tela.find('[data-acao="continuar"]').trigger('click');
      await flushPromises();

      expect(respostas.onboarding.consentimentoSaude).toBe(true);
      expect(push).toHaveBeenCalledWith('/onboarding/saude');
    });

    it('MOT-12: pular não grava saúde nenhuma, e a pessoa segue no modo conservador', async () => {
      const tela = montar(ConsentimentoDeSaudePage);
      await flushPromises();

      await tela.find('[data-acao="pular"]').trigger('click');
      await flushPromises();

      expect(respostas.onboarding.consentimentoSaude).toBe(false);
      expect(respostas.saude).toBeNull();
      // Pular o consentimento não é pular o onboarding: as etapas seguintes
      // não têm nada de saúde, e perdê-las por isso seria castigo.
      expect(push).toHaveBeenCalledWith('/onboarding/ayurveda');
    });

    it('a tela diz o que acontece com quem não consente', async () => {
      const tela = montar(ConsentimentoDeSaudePage);
      await flushPromises();

      // Sem isto, "Pular" é uma escolha feita às cegas sobre dado sensível.
      expect(tela.text()).toContain('mais conservadoras');
    });
  });

  describe('ONB-05: Ayurveda', () => {
    it('o resultado de Prakṛti aparece sem porcentagem', async () => {
      // AYU-001 proíbe precisão matemática falsa: nada de "68% Vata".
      const tela = montar(AyurvedaPage);
      await flushPromises();

      expect(tela.text()).not.toMatch(/\d+\s*%/);
    });

    it('fala em estimativa, e não em diagnóstico', async () => {
      const tela = montar(AyurvedaPage);
      await flushPromises();

      expect(tela.text().toLowerCase()).toContain('estimativa');
    });
  });
});
