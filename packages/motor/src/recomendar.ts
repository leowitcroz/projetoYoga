import type {
  AcervoDoDia,
  Candidato,
  Conteudo,
  ContextoUsuario,
  Exclusao,
  PraticaRecomendada,
  ResultadoDia,
} from '@life/shared';
import { CONFIG_V1, type EngineConfig } from './configuracao.js';
import { estadoFuncional, perfilDoDia, periodoDoDia } from './estado.js';
import { avisoDeDor, explicar } from './explicacao.js';
import { duracaoIdealMinima, filtrarPorTempoENivel } from './filtros.js';
import { aplicarModificadores } from './modificadores.js';
import { modificadoresDeAprendizado } from './aprendizado.js';
import { avisoDePersistencia, filtrarPorSeguranca } from './seguranca.js';
import { adiarSensiveisAposRefeicao, perguntaSobreRefeicao } from './pergunta-adaptativa.js';
import { arredondar, calcularScoreBase } from './score.js';
import { aprendaHoje } from './aprenda-hoje.js';
import { ayurvedaHoje } from './ayurveda-hoje.js';
import { cozinhaHoje } from './cozinha-hoje.js';
import { planejarJornada } from './jornada.js';
import { descobertaDoDia } from './descoberta.js';
import { foiConcluida } from './historico.js';

export interface OpcoesDoMotor {
  /** Relógio de referência. Recebido de fora para o motor ser determinístico. */
  agora?: Date;
  /**
   * Quem pede a recomendação, para a descoberta do dia (HOME-06) não ser a
   * mesma para todo mundo. Número qualquer, estável por pessoa.
   */
  semente?: number;
  /**
   * O dia de quem pratica, AAAA-MM-DD.
   *
   * Separado de `agora` de propósito: o histórico grava o dia no fuso do
   * aparelho (CHK-02), e o processo que calcula pode estar em outro. Sem
   * isto, uma API em UTC diz que um aluno em BRT praticou "ontem" o que ele
   * fez às 21h de hoje. Ausente, cai no relógio — que é o certo para quem
   * chama o motor sem saber de fuso nenhum (os testes, por exemplo).
   */
  dia?: string;
  config?: EngineConfig;
  /**
   * Aulas, orientações e receitas para as etapas 7, 8 e 9.
   *
   * Opcional porque a prática do dia nunca dependeu disto: quem só quer a
   * recomendação de prática não precisa carregar o acervo inteiro, e cada
   * etapa que não recebe o seu simplesmente não acontece.
   */
  acervo?: AcervoDoDia;
}

/**
 * Função pública do Motor LIFE (F1.17).
 *
 * Roda as etapas da aba 08 da Matriz, na ordem:
 *   1. segurança  → 2. tempo → 3. nível → 4. score → 5. modificadores
 *   → 6. principal + alternativa → 7. aprenda → 8. ayurveda → 9. cozinha
 *
 * As etapas 7, 8 e 9 vêm **depois** da seleção da prática porque a etapa 7 lê
 * a prática escolhida: é o "fazer → entender" do APR-007. A camada de jornada
 * roda sempre, porque só depende do contexto.
 *
 * É uma função pura: sem banco, sem HTTP, sem relógio próprio. A mesma
 * entrada devolve sempre a mesma saída.
 */
export function recomendarDia(
  contexto: ContextoUsuario,
  catalogo: Conteudo[],
  opcoes: OpcoesDoMotor = {},
): ResultadoDia {
  const config = opcoes.config ?? CONFIG_V1;
  const agora = opcoes.agora ?? new Date();
  const hoje = opcoes.dia ?? diaDe(agora);
  const periodo = periodoDoDia(agora);

  // Etapa 1 — segurança. Nada volta depois daqui (SEG-R01).
  const seguranca = filtrarPorSeguranca(catalogo, contexto, config);
  const exclusoes: Exclusao[] = [...seguranca.exclusoes];

  // Etapas 2 e 3 — tempo e nível técnico.
  const filtrados = filtrarPorTempoENivel(seguranca.seguros, contexto, config);
  exclusoes.push(...filtrados.exclusoes);

  // Estado do dia, que alimenta o score.
  const { perfil: pedidoDoDia } = perfilDoDia(contexto.checkin, periodo, config);
  const estado = estadoFuncional(contexto.checkin, pedidoDoDia, periodo);

  // Etapas 4 e 5 — score base e modificadores.
  const ranking: Candidato[] = filtrados.candidatos
    .map(({ conteudo, status }) => {
      const { criterios, total } = calcularScoreBase(conteudo, contexto, pedidoDoDia, config);
      // O aprendizado entra depois dos modificadores de sempre e antes da
      // ordenação: é ajuste de prioridade (MOT-20), nunca filtro. Nenhuma
      // regra APR tira um candidato do ranking.
      const modificadores = [
        ...aplicarModificadores(conteudo, status, contexto, config, hoje),
        ...modificadoresDeAprendizado(conteudo, contexto, config, status, hoje),
      ];
      const ajuste = modificadores.reduce((soma, item) => soma + item.pontos, 0);

      return {
        conteudo,
        statusSeguranca: status,
        criterios,
        scoreBase: total,
        modificadores,
        scoreFinal: arredondar(Math.max(0, total + ajuste)),
      };
    })
    // Empate desempatado pelo id, para a saída nunca depender da ordem do catálogo.
    .sort((a, b) => b.scoreFinal - a.scoreFinal || a.conteudo.id.localeCompare(b.conteudo.id));

  // CTX-001 — quem comeu há pouco não recebe prática que pede estômago vazio.
  const elegiveis = adiarSensiveisAposRefeicao(ranking, contexto);

  // Etapa 6 — principal e alternativa de natureza diferente (MOT-08).
  const principal = elegiveis[0];
  const alternativa = principal ? escolherAlternativa(elegiveis, principal) : undefined;

  const auditoria = {
    versaoConfig: config.versao,
    estadoFuncional: estado,
    modoConservador: seguranca.modoConservador,
    totalNoCatalogo: catalogo.length,
    candidatosConsiderados: ranking.length,
    exclusoes,
    ranking,
    persistencia: avisoDePersistencia(contexto, config),
    ajusteDeTempo: avisoDeTempo(principal, contexto, config),
  };

  const escolhida = principal ? montar(principal, contexto, estado) : undefined;
  const acervo = opcoes.acervo;

  // HOME-06 — a sugestão de explorar, de natureza diferente das duas que já
  // estão na tela. A semente prende a escolha ao par pessoa + dia: a `semente`
  // das opções é o que identifica a pessoa (o contexto não carrega id, e não
  // vai carregar: o motor não precisa saber quem é), e o dia vem do relógio.
  const naTela = [principal, alternativa].filter((item) => item !== undefined);
  const descoberta = descobertaDoDia(elegiveis, naTela, `${opcoes.semente ?? 0}:${hoje}`);

  return {
    principal: escolhida,
    alternativa: alternativa ? montar(alternativa, contexto, estado) : undefined,
    estadoFuncional: estado,
    // A pessoa precisa saber tanto da dor quanto de a prática ter vindo mais
    // curta do que o tempo que ela reservou.
    aviso: [avisoDeDor(contexto), auditoria.ajusteDeTempo].filter(Boolean).join(' ') || undefined,
    // MOT-18 — só quando a resposta mudaria a escolha.
    perguntaPendente: perguntaSobreRefeicao(elegiveis, contexto),
    // Etapas 7, 8 e 9: cada uma só responde se o seu acervo veio.
    aprendaHoje: acervo?.aulas && aprendaHoje(contexto, acervo.aulas, escolhida, config),
    ayurvedaHoje: acervo?.orientacoes && ayurvedaHoje(contexto, acervo.orientacoes, config),
    cozinhaHoje: acervo?.receitas && cozinhaHoje(contexto, acervo.receitas, config, agora),
    // A jornada não tem acervo para faltar: roda sempre (MOT-19).
    jornada: planejarJornada(contexto, config, agora),
    descoberta: descoberta ? montar(descoberta, contexto, estado) : undefined,
    // CTX-004 — sai do histórico, que já traz a prática de hoje. Só conclusão
    // conta: desde o F6.3 a interrupção também chega aqui, e o HOME-05 escreve
    // "Você já praticou hoje" em cima deste campo — dizer isso a quem saiu aos
    // três minutos é o app afirmando um fato falso sobre o dia da pessoa.
    jaPraticouHoje: contexto.historico.some((item) => item.dia === hoje && foiConcluida(item)),
    auditoria,
  };
}

/** O dia do relógio do aparelho, no formato que o histórico usa. */
function diaDe(agora: Date): string {
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

/**
 * Quando a prática escolhida é bem mais curta que o tempo reservado, a pessoa
 * merece saber por quê — senão parece que o app ignorou o que ela respondeu.
 */
function avisoDeTempo(
  principal: Candidato | undefined,
  contexto: ContextoUsuario,
  config: EngineConfig,
): string | undefined {
  if (!principal) return undefined;

  const ideal = duracaoIdealMinima(contexto.checkin.tempo, config);
  if (principal.conteudo.duracaoMin >= ideal) return undefined;

  return `Você tem ${contexto.checkin.tempo} minutos, mas hoje o indicado é uma prática de ${principal.conteudo.duracaoMin}. O tempo que sobrar é seu.`;
}

/**
 * A alternativa precisa ser de outra natureza (MOT-08): outra modalidade ou,
 * não havendo, uma demanda física bem diferente. Oferecer duas variações da
 * mesma coisa não é escolha.
 */
function escolherAlternativa(ranking: Candidato[], principal: Candidato): Candidato | undefined {
  const outraModalidade = ranking.find(
    (item) => item.conteudo.modalidade !== principal.conteudo.modalidade,
  );
  if (outraModalidade) return outraModalidade;

  return ranking.find(
    (item) =>
      item.conteudo.id !== principal.conteudo.id &&
      Math.abs(item.conteudo.demandaFisica - principal.conteudo.demandaFisica) >= 2,
  );
}

function montar(
  candidato: Candidato,
  contexto: ContextoUsuario,
  estado: ResultadoDia['estadoFuncional'],
): PraticaRecomendada {
  return {
    conteudo: candidato.conteudo,
    scoreFinal: candidato.scoreFinal,
    explicacao: explicar(candidato, contexto, estado),
  };
}
