import { beforeEach, describe, expect, it } from 'vitest';
import {
  carregarRespostasSalvas,
  guardarPasso,
  guardarSaude,
  limparRespostas,
  passoEmQueParou,
  respostas,
} from './respostas.js';

/**
 * Retomada do onboarding (ONB-08).
 *
 * As respostas ficam no aparelho porque são dadas antes de haver conta. Se o
 * app fechar no meio, a pessoa volta para a etapa em que parou — e não para o
 * começo, refazendo seis telas que ela já respondeu.
 */
describe('respostas do onboarding', () => {
  beforeEach(async () => {
    localStorage.clear();
    await limparRespostas();
  });

  it('guarda e relê o que foi respondido', async () => {
    await guardarPasso(1, { objetivoPrincipal: 'estresse', objetivosSecundarios: ['sono'] });
    await guardarSaude(['ansiedade']);

    respostas.onboarding = {};
    respostas.saude = null;
    await carregarRespostasSalvas();

    expect(respostas.onboarding.objetivoPrincipal).toBe('estresse');
    expect(respostas.onboarding.passoConcluido).toBe(3);
    expect(respostas.saude).toEqual({ condicoes: ['ansiedade'] });
  });

  describe('ONB-08: onde a pessoa parou', () => {
    it('devolve null quando o onboarding nem começou', async () => {
      expect(await passoEmQueParou()).toBeNull();
    });

    it('devolve a rota da etapa em que parou', async () => {
      await guardarPasso(2, { experiencia: { asanas: 'basico' } });

      // A etapa 3 começa pelo consentimento, não pela lista de condições
      // (ONB-03): retomar direto nas condições pularia a autorização.
      expect(await passoEmQueParou()).toBe('/onboarding/consentimento-saude');
    });

    it('devolve a rota da etapa seguinte, não a já respondida', async () => {
      await guardarPasso(4, { constituicao: 'vata' });

      expect(await passoEmQueParou()).toBe('/onboarding/preferencias');
    });

    it('devolve null quando todas as etapas foram respondidas', async () => {
      await guardarPasso(6, { alergias: [], alergiasRespondido: true });

      // Respondeu tudo: o lugar de voltar é a criação de conta, e quem decide
      // isso é a tela — não há etapa de onboarding pendente para retomar.
      expect(await passoEmQueParou()).toBeNull();
    });

    it('lê do aparelho, e não só da memória desta sessão', async () => {
      // É o caso que o requisito descreve: o app foi fechado e aberto de novo.
      await guardarPasso(3, {});
      respostas.onboarding = {};
      respostas.saude = null;

      expect(await passoEmQueParou()).toBe('/onboarding/ayurveda');
    });
  });
});
