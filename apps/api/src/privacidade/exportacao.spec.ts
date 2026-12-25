import { describe, expect, it } from 'vitest';
import { montarExportacao, type LinhasDoTitular } from './exportacao.js';

/**
 * "Baixar meus dados" (EU-05).
 *
 * Duas coisas moldam estes testes: o pacote tem de trazer tudo o que é da
 * pessoa, e **nada** do que é segredo nosso (hash de senha, token). E saúde
 * só sai com consentimento ativo (PRIV-01).
 */

const COMPLETAS: LinhasDoTitular = {
  conta: {
    nome: 'Ana de Teste',
    email: 'ana@life.local',
    telefone: '(11) 91234-5678',
    criadoEm: new Date('2026-09-10T12:00:00Z'),
    senhaHash: '$2b$10$naoDeveSair',
    emailVerificadoEm: new Date('2026-09-10T12:05:00Z'),
  },
  perfil: {
    objetivoPrincipal: 'estresse',
    objetivosSecundarios: ['sono'],
    experiencia: { asanas: 'basico' },
    constituicao: 'vata',
    estadoAtual: 'leve',
    estilos: ['Hatha'],
    temas: ['Filosofia'],
    horarioPreferido: 'manha',
    frequenciaDesejada: 3,
    alergias: ['gluten'],
    alergiasRespondido: true,
    passoConcluido: 6,
  },
  condicoes: ['ansiedade'],
  ayurvedaSemanal: [
    { semana: '2026-W52', apetite: 'intensa', intestino: 'solto', sinais: ['azia'] },
  ],
  consentimentoDeSaude: true,
  consentimentos: [
    { tipo: 'PRIVACIDADE', aceito: true, versao: '2026-09-10', criadoEm: new Date('2026-09-10') },
  ],
  checkins: [{ dia: '2026-09-28', sono: 'ruim', energia: 'baixa' }],
  praticas: [{ dia: '2026-09-28', conteudoId: 'C-001', tipo: 'CONCLUIDA' }],
  aulas: [{ lessonId: 'AULA-1', concluidaEm: new Date('2026-09-28') }],
  receitasSalvas: [{ recipeId: 'REC-1', criadoEm: new Date('2026-09-28') }],
  anotacoes: [{ dia: '2026-09-28', texto: 'Hoje a respiração ficou mais longa.' }],
  versaoDaPolitica: '2026-09-10',
  geradoEm: new Date('2026-12-24T09:00:00Z'),
};

describe('montarExportacao (EU-05)', () => {
  it('o pacote traz conta, perfil, saúde, check-ins, histórico e receitas salvas', () => {
    const pacote = montarExportacao(COMPLETAS);

    expect(Object.keys(pacote)).toEqual(
      expect.arrayContaining([
        'geradoEm',
        'versaoDaPolitica',
        'conta',
        'perfil',
        'saude',
        'consentimentos',
        'checkins',
        'praticas',
        'aulas',
        'receitasSalvas',
      ]),
    );
    expect(pacote.conta.email).toBe('ana@life.local');
    expect(pacote.checkins).toHaveLength(1);
    expect(pacote.praticas).toHaveLength(1);
  });

  it('nada de segredo nosso sai no pacote', () => {
    // O hash da senha é nosso mecanismo de defesa, não um dado do titular:
    // entregá-lo num arquivo que a pessoa vai guardar no celular aumenta a
    // superfície de ataque sem dar a ela nada que ela já não saiba.
    const texto = JSON.stringify(montarExportacao(COMPLETAS));

    expect(texto).not.toMatch(/senhaHash|\$2b\$|refreshToken|accessToken/i);
  });

  it('PRIV-01: sem consentimento ativo, o pacote não traz saúde nenhuma', () => {
    // Nem a chave com lista vazia: lista vazia é uma resposta ("não tenho"),
    // e quem revogou não respondeu nada.
    const pacote = montarExportacao({ ...COMPLETAS, consentimentoDeSaude: false, condicoes: [] });

    expect(pacote.saude).toBeNull();
  });

  it('PRIV-01: as alergias saem do perfil e entram na saúde', () => {
    // Alergia mora no `OnboardingProfile` por acidente de modelagem, mas é
    // dado de saúde: deixá-la no bloco de perfil faria o pacote entregar
    // saúde a quem revogou o consentimento.
    const comConsentimento = montarExportacao(COMPLETAS);
    expect(comConsentimento.saude).toMatchObject({
      condicoes: ['ansiedade'],
      alergias: ['gluten'],
    });
    expect(comConsentimento.perfil).not.toHaveProperty('alergias');

    const semConsentimento = montarExportacao({ ...COMPLETAS, consentimentoDeSaude: false });
    expect(JSON.stringify(semConsentimento)).not.toMatch(/gluten|ansiedade/);
  });

  it('a constituição ayurvédica também é saúde', () => {
    const semConsentimento = montarExportacao({ ...COMPLETAS, consentimentoDeSaude: false });

    expect(semConsentimento.perfil).not.toHaveProperty('constituicao');
    expect(JSON.stringify(semConsentimento)).not.toMatch(/vata/);
  });

  it('AYV-02: o check-in semanal de Ayurveda é saúde, e sai no bloco de saúde', () => {
    const pacote = montarExportacao(COMPLETAS);

    expect(pacote.saude?.ayurvedaSemanal).toEqual([
      { semana: '2026-W52', apetite: 'intensa', intestino: 'solto', sinais: ['azia'] },
    ]);
    // E não vaza por fora do bloco: quem revogou não recebe nada disto.
    const semConsentimento = montarExportacao({ ...COMPLETAS, consentimentoDeSaude: false });
    expect(JSON.stringify(semConsentimento)).not.toContain('2026-W52');
  });

  it('o pacote diz quando foi gerado e sob qual versão da política', () => {
    const pacote = montarExportacao(COMPLETAS);

    expect(pacote.geradoEm).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(pacote.versaoDaPolitica).toBe('2026-09-10');
  });

  it('o histórico de consentimentos vai junto, aceites e revogações', () => {
    const pacote = montarExportacao({
      ...COMPLETAS,
      consentimentos: [
        { tipo: 'SAUDE', aceito: true, versao: '2026-09-10', criadoEm: new Date('2026-09-10') },
        { tipo: 'SAUDE', aceito: false, versao: '2026-09-10', criadoEm: new Date('2026-12-01') },
      ],
    });

    // A revogação é parte do histórico que a LGPD manda guardar: some o dado,
    // não o registro de que houve consentimento e de que ele foi retirado.
    expect(pacote.consentimentos).toHaveLength(2);
    expect(pacote.consentimentos[1]).toMatchObject({ tipo: 'SAUDE', aceito: false });
  });
});

/**
 * P-06 — "Minhas anotações".
 *
 * A anotação é texto que a pessoa escreveu: dado do titular por excelência,
 * e a política de privacidade já publicada promete entregá-lo. Ela fica fora
 * do bloco `saude` de propósito — não é condição nem leitura ayurvédica, e
 * quem revoga o consentimento de saúde não perde o que escreveu.
 */
describe('as anotações no pacote (P-06)', () => {
  it('o pacote traz as anotações', () => {
    const pacote = montarExportacao(COMPLETAS);

    expect(pacote.anotacoes).toEqual([
      { dia: '2026-09-28', texto: 'Hoje a respiração ficou mais longa.' },
    ]);
  });

  it('quem revogou o consentimento de saúde continua recebendo o que escreveu', () => {
    const pacote = montarExportacao({ ...COMPLETAS, consentimentoDeSaude: false });

    expect(pacote.saude).toBeNull();
    expect(pacote.anotacoes).toHaveLength(1);
  });
});
