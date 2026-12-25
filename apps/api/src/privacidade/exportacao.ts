/**
 * "Baixar meus dados" (EU-05), a parte pura.
 *
 * A LGPD dá ao titular o direito de receber o que é dele em formato legível.
 * Duas regras moldam este arquivo:
 *
 *  - **o que é nosso não sai.** Hash de senha e token são mecanismo de
 *    defesa, não dado do titular: entregá-los num arquivo que a pessoa vai
 *    guardar no celular aumenta a superfície de ataque sem dar a ela nada
 *    que ela já não saiba;
 *  - **saúde só sai com consentimento ativo** (PRIV-01). E saúde é mais do
 *    que a tabela `HealthProfile`: a constituição ayurvédica e as alergias
 *    moram no `OnboardingProfile` por acidente de modelagem, e precisam sair
 *    do bloco de perfil para o bloco de saúde — senão o pacote entregaria
 *    saúde a quem revogou.
 */

export interface LinhasDoTitular {
  conta: {
    nome: string;
    email: string;
    telefone: string | null;
    criadoEm: Date;
    senhaHash?: string;
    emailVerificadoEm: Date | null;
  };
  perfil: {
    objetivoPrincipal: string | null;
    objetivosSecundarios: string[];
    experiencia: unknown;
    constituicao: string | null;
    estadoAtual: string | null;
    estilos: string[];
    temas: string[];
    horarioPreferido: string | null;
    frequenciaDesejada: number | null;
    alergias: string[];
    alergiasRespondido: boolean;
    passoConcluido: number;
  } | null;
  condicoes: string[];
  /** Check-ins semanais de Ayurveda (AYV-02) — também são dado de saúde. */
  ayurvedaSemanal: Record<string, unknown>[];
  consentimentoDeSaude: boolean;
  consentimentos: { tipo: string; aceito: boolean; versao: string; criadoEm: Date }[];
  checkins: Record<string, unknown>[];
  praticas: Record<string, unknown>[];
  aulas: Record<string, unknown>[];
  receitasSalvas: Record<string, unknown>[];
  /** "Minhas anotações" (P-06): texto escrito pela pessoa. */
  anotacoes: Record<string, unknown>[];
  versaoDaPolitica: string;
  geradoEm: Date;
}

export interface DadosDoTitular {
  geradoEm: string;
  versaoDaPolitica: string;
  conta: {
    nome: string;
    email: string;
    telefone: string | null;
    criadoEm: string;
    emailVerificado: boolean;
  };
  perfil: Record<string, unknown> | null;
  saude: {
    condicoes: string[];
    alergias: string[];
    constituicao: string | null;
    estadoAtual: string | null;
    ayurvedaSemanal: Record<string, unknown>[];
  } | null;
  consentimentos: { tipo: string; aceito: boolean; versao: string; criadoEm: string }[];
  checkins: Record<string, unknown>[];
  praticas: Record<string, unknown>[];
  aulas: Record<string, unknown>[];
  receitasSalvas: Record<string, unknown>[];
  /*
   * As anotações ficam fora do bloco `saude` de propósito.
   *
   * Não são condição marcada nem leitura ayurvédica: são o texto que a pessoa
   * escreveu, e a política já publicada os lista à parte. Quem revoga o
   * consentimento de saúde não perde o que escreveu — perderia se estivessem
   * no bloco que o consentimento governa.
   */
  anotacoes: Record<string, unknown>[];
}

export function montarExportacao(linhas: LinhasDoTitular): DadosDoTitular {
  const perfil = linhas.perfil;

  return {
    geradoEm: linhas.geradoEm.toISOString(),
    versaoDaPolitica: linhas.versaoDaPolitica,

    conta: {
      nome: linhas.conta.nome,
      email: linhas.conta.email,
      telefone: linhas.conta.telefone,
      criadoEm: linhas.conta.criadoEm.toISOString(),
      // A data da verificação não acrescenta nada para quem lê; o que importa
      // é se o e-mail está confirmado.
      emailVerificado: linhas.conta.emailVerificadoEm !== null,
    },

    perfil: perfil
      ? {
          objetivoPrincipal: perfil.objetivoPrincipal,
          objetivosSecundarios: perfil.objetivosSecundarios,
          experiencia: perfil.experiencia,
          estilos: perfil.estilos,
          temas: perfil.temas,
          horarioPreferido: perfil.horarioPreferido,
          frequenciaDesejada: perfil.frequenciaDesejada,
          passoConcluido: perfil.passoConcluido,
        }
      : null,

    saude: linhas.consentimentoDeSaude
      ? {
          condicoes: linhas.condicoes,
          alergias: perfil?.alergias ?? [],
          constituicao: perfil?.constituicao ?? null,
          estadoAtual: perfil?.estadoAtual ?? null,
          ayurvedaSemanal: linhas.ayurvedaSemanal,
        }
      : null,

    // O histórico de consentimento fica mesmo depois da revogação: some o
    // dado, não o registro de que houve consentimento e de que foi retirado.
    consentimentos: linhas.consentimentos.map((consentimento) => ({
      tipo: consentimento.tipo,
      aceito: consentimento.aceito,
      versao: consentimento.versao,
      criadoEm: consentimento.criadoEm.toISOString(),
    })),

    checkins: linhas.checkins,
    praticas: linhas.praticas,
    aulas: linhas.aulas,
    receitasSalvas: linhas.receitasSalvas,
    anotacoes: linhas.anotacoes,
  };
}
