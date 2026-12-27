import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O contrato do cadastro (AUTH-01, ONB-03).
 *
 * A API valida com `forbidNonWhitelisted`: um campo a mais no corpo não é
 * ignorado, é 400. E `respostas.onboarding` é o que o app guarda no aparelho,
 * que não é a mesma coisa que o que a API aceita — `consentimentoSaude` mora
 * ali porque a tela do ONB-03 precisa lembrar a resposta entre uma sessão e
 * outra, mas na API ele viaja como `aceiteSaude`, no topo do corpo.
 *
 * Mandar o pacote inteiro do aparelho como se fosse o contrato da API é o que
 * derrubou o cadastro no iPhone 13 em 26/12/2026.
 */

const chamar = vi.fn();
vi.mock('./api.js', () => ({
  chamar: (...args: unknown[]) => chamar(...args),
  ErroDaApi: class extends Error {},
}));
vi.mock('./armazenamento.js', () => ({
  guardar: vi.fn(),
  ler: vi.fn(async () => null),
  apagar: vi.fn(),
}));
vi.mock('./sessao.js', () => ({
  salvarSessao: vi.fn(),
  limparSessao: vi.fn(),
  carregarSessaoSalva: vi.fn(),
  ehContaDeEquipe: (papel?: string) => papel !== undefined && papel !== 'ALUNO',
  sessao: { value: null },
}));
vi.mock('./checkin-do-dia.js', () => ({ esquecerCheckin: vi.fn() }));

import { criarConta, entrar } from './conta';
import { guardarPasso, limparRespostas, registrarConsentimentoSaude } from './respostas';

const CADASTRO = {
  nome: 'Ana Teste',
  email: 'ana@teste.local',
  telefone: '(11) 91234-5678',
  senha: 'senha-bem-grande',
  aceitePrivacidade: true,
};

/** O corpo que a API recebeu na última chamada. */
function corpoEnviado(): Record<string, unknown> {
  const [, opcoes] = chamar.mock.calls.at(0) ?? [];
  return (opcoes as { corpo: Record<string, unknown> }).corpo;
}

describe('criarConta — o corpo que vai para /auth/registro', () => {
  beforeEach(async () => {
    chamar.mockReset();
    chamar.mockResolvedValue({ precisaVerificarEmail: true, email: CADASTRO.email });
    await limparRespostas();
  });

  it('não manda `consentimentoSaude` dentro de `onboarding`', async () => {
    await registrarConsentimentoSaude(true);
    await guardarPasso(1, { objetivoPrincipal: 'estresse' });

    await criarConta(CADASTRO);

    const onboarding = corpoEnviado().onboarding as Record<string, unknown>;
    expect(Object.keys(onboarding)).not.toContain('consentimentoSaude');
  });

  it('leva o consentimento como `aceiteSaude`, no topo do corpo', async () => {
    await registrarConsentimentoSaude(true);

    await criarConta(CADASTRO);

    expect(corpoEnviado().aceiteSaude).toBe(true);
  });

  it('recusa registrada vira `aceiteSaude: false`, e não ausência', async () => {
    await registrarConsentimentoSaude(false);

    await criarConta(CADASTRO);

    expect(corpoEnviado().aceiteSaude).toBe(false);
  });

  it('deixa conta de equipe entrar, porque a gestão agora vive aqui', async () => {
    chamar.mockResolvedValue({
      precisaVerificarEmail: false,
      accessToken: 'a',
      refreshToken: 'r',
      expiraEm: 0,
      usuario: { id: '1', nome: 'Ana', email: 'ana@life.local', papel: 'PROFESSOR' },
    });

    await expect(entrar('ana@life.local', 'senha')).resolves.toMatchObject({
      usuario: { papel: 'PROFESSOR' },
    });
  });

  it('manda as respostas dos passos que a API conhece', async () => {
    await guardarPasso(1, { objetivoPrincipal: 'sono', objetivosSecundarios: ['estresse'] });
    await guardarPasso(2, { experiencia: { asanas: 'basico' } });

    await criarConta(CADASTRO);

    expect(corpoEnviado().onboarding).toMatchObject({
      objetivoPrincipal: 'sono',
      objetivosSecundarios: ['estresse'],
      experiencia: { asanas: 'basico' },
    });
  });
});
