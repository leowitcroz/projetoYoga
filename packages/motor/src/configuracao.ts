import type {
  AprPonderada,
  CondicaoDeSaude,
  PerfilDeEfeito,
  RegiaoDaDor,
  StatusSeguranca,
} from '@life/shared';

/**
 * Configuração do Motor LIFE, versão 1.
 *
 * Tudo aqui é transcrição direta da Matriz Técnica 1.1, com os IDs originais.
 * Nada de número solto no meio do código: quem quiser mudar um peso mexe aqui,
 * e o resultado continua rastreável até o documento do cliente.
 */

export type ChaveDeCarga =
  | 'cargaCervical'
  | 'cargaJoelho'
  | 'cargaLombar'
  | 'cargaOmbros'
  | 'cargaPunhos'
  | 'cargaQuadril'
  | 'riscoQueda'
  | 'demandaCardiovascular'
  | 'mudancaRapidaPosicao';

/** Uma linha do Bloco 1 da Matriz. */
export interface RegraSeguranca {
  id: string;
  /** O que aciona a regra: uma condição de saúde ou uma dor de hoje. */
  gatilho:
    | { tipo: 'condicao'; condicao: CondicaoDeSaude }
    | { tipo: 'dor'; regiao: RegiaoDaDor; intensidadeMinima: 'leve' | 'forte' };
  /** Campo do conteúdo que a regra observa. */
  campo: ChaveDeCarga | 'invertida' | 'retencaoRespiratoria' | 'gestacaoNaoRevisada';
  /** A partir de que valor a regra vale (para campos 0–3). */
  nivelGatilho: number;
  status: StatusSeguranca;
  descricao: string;
}

/** Uma linha do Bloco 2 da Matriz: o estado do dia modulando as dimensões. */
export interface RegraEstado {
  id: string;
  descricao: string;
  efeito: Partial<PerfilDeEfeito>;
}

export interface PesosDoRanking {
  estado: number;
  objetivoPrincipal: number;
  objetivosSecundarios: number;
  perfil: number;
  ayurveda: number;
  preferencias: number;
  historico: number;
}

export interface Modificadores {
  continuidade: number;
  repeticaoOntem: number;
  repeticaoTresDias: number;
  /** Fatia das sugestões secundárias reservada a conteúdo novo (MOT-07). */
  fatiaDeDescoberta: number;
}

/**
 * Como o tempo escolhido no check-in entra na decisão (MOT-03).
 *
 * O tempo disponível é um teto que ninguém ultrapassa — não se oferece 70
 * minutos para quem tem 60. Abaixo do teto, porém, ele é uma **preferência**,
 * não uma exigência: se a melhor prática para o estado de hoje é mais curta,
 * ela vence. A pessoa disse quanto tempo tem, não quanto tempo precisa gastar.
 */
export interface JanelaDeTempo {
  /** Quantos minutos abaixo do escolhido ainda contam como "do tamanho certo". */
  tolerancia: number;
  /**
   * A partir daqui o degrau é aberto: quem escolhe "60+" aceita 55 minutos ou
   * qualquer coisa mais longa.
   */
  aberturaAPartirDe: number;
  /**
   * Quanto perde, no máximo, a prática que usa muito menos tempo do que o
   * disponível. É de propósito menor que o peso do estado do dia (30): assim a
   * prática certa para hoje ainda ganha de uma do tamanho certo que não serve.
   *
   * E é de propósito **acima de 20**. A Matriz 1.1 trazia 15, e com 15 a
   * penalidade de quem usa um terço do tempo reservado dá exatamente −10 — o
   * mesmo valor do bônus de continuidade de trilha (`modificadores.
   * continuidade`). Os dois se cancelavam, e o tempo sumia da decisão: quem
   * estava bem e separava uma hora recebia uma prática de 20 minutos. Para o
   * tempo superar a continuidade quando metade do tempo seria desperdiçada é
   * preciso `penalidadeMaxima × 0,5 > 10`. Ver a seção 12 do plano.
   */
  penalidadeMaxima: number;
}

/** Etapa 7 — Aprenda Hoje (aba 06 da Matriz). */
export interface ConfigAprender {
  /** APR-007: aula anterior da trilha concluída pesa a favor da seguinte. */
  bonusTrilha: number;
}

/** Etapa 8 — Ayurveda Hoje (aba 04 da Matriz). */
export interface ConfigAyurveda {
  /**
   * Quantos sinais concordantes bastam para exibir a leitura (MOT-16).
   *
   * AYU-002 diz em prosa que "um sinal isolado não define dosha", sem dar o
   * número. Dois é a leitura mínima dessa frase, e fica aqui para o professor
   * poder subir no painel sem mexer em código.
   */
  sinaisParaConfiar: number;
}

/** Etapa 9 — Cozinha Hoje (aba 08, etapa 9). */
export interface ConfigCozinha {
  /** Somam 100, como os pesos da aba 05. */
  pesos: { objetivo: number; digestao: number; ayurveda: number; horario: number };
}

/** Camada de jornada (aba 11 da Matriz). */
export interface ConfigJornada {
  /**
   * Meta semanal de quem não declarou frequência (JOR-002).
   *
   * O cadastro ainda não faz essa pergunta; até o ONB-06 fazer, todo mundo
   * começa em três sessões, que é a meta mais citada na aba 11.
   */
  sessoesPadrao: number;
  /** JOR-001: o objetivo estratégico é revisto nesta janela, não todo dia. */
  janelaDeRevisaoDias: number;
}

/**
 * Aprendizado do sistema (aba 06 da Matriz, MOT-20).
 *
 * Tudo aqui é peso, e por isso mora na config em vez de ficar escrito no
 * código: o painel edita a `EngineConfig` (F3.11), e zerar um efeito tem de
 * ser capaz de desligar uma regra sem precisar de uma versão nova do app.
 */
export interface ConfigAprendizado {
  /** Recência "Alta" da aba 06, em dias. */
  janelaAlta: number;
  /** Recência "Média" da aba 06, em dias. */
  janelaMedia: number;
  /** Quantas práticas recentes a API entrega ao motor. */
  historicoMaximo: number;
  /** Ocorrências mínimas por regra (coluna da aba 06). */
  ocorrenciasMinimas: Record<AprPonderada, number>;
  /**
   * Quantos minutos em volta da faixa concluída ainda contam como "desta
   * duração" no APR-001.
   *
   * Sem folga a faixa fica rígida demais: quem conclui sempre 25 minutos não
   * receberia empurrão nenhum numa prática de 30, que para a pessoa é a mesma
   * coisa. Cinco minutos é a mesma folga que o `tempo.tolerancia` usa para
   * decidir o que é "do tamanho pedido".
   */
  toleranciaDaFaixa: number;
  /** Efeito máximo em pontos por regra (coluna da aba 06). */
  efeitos: Record<AprPonderada, number>;
  /**
   * Teto da soma de todos os modificadores APR num mesmo candidato.
   *
   * A aba 06 abre dizendo que o aprendizado "não substitui segurança nem
   * objetivos deliberados". Sem teto, sete regras somando chegam a 24 pontos
   * e passam o peso do estado do dia (MOT-06): a preferência observada
   * venceria o que a pessoa respondeu hoje.
   */
  tetoDaSoma: number;
}

export interface EngineConfig {
  versao: string;
  pesos: PesosDoRanking;
  modificadores: Modificadores;
  tempo: JanelaDeTempo;
  seguranca: RegraSeguranca[];
  estado: RegraEstado[];
  /** Demanda física máxima no modo conservador (MOT-12). */
  demandaMaximaConservadora: number;
  /** A partir de quantos dias seguidos com dor o motor avisa (SEG-R03). */
  diasParaPersistencia: number;
  aprender: ConfigAprender;
  ayurveda: ConfigAyurveda;
  cozinha: ConfigCozinha;
  jornada: ConfigJornada;
  aprendizado: ConfigAprendizado;
}

/** Bloco 1 — Segurança. Cada item é uma linha da aba 01 da Matriz. */
const seguranca: RegraSeguranca[] = [
  // Dor de hoje aciona o Bloco 1 mesmo sem condição cadastrada (SEG-R05).
  {
    id: 'SEG-001',
    gatilho: { tipo: 'dor', regiao: 'cervical', intensidadeMinima: 'leve' },
    campo: 'cargaCervical',
    nivelGatilho: 3,
    status: 'bloquear',
    descricao: 'Dor cervical hoje: fora as práticas de carga cervical elevada',
  },
  {
    id: 'SEG-002',
    gatilho: { tipo: 'dor', regiao: 'cervical', intensidadeMinima: 'leve' },
    campo: 'cargaCervical',
    nivelGatilho: 2,
    status: 'adaptar',
    descricao: 'Dor cervical hoje: usar versão adaptada quando houver',
  },
  {
    id: 'SEG-009',
    gatilho: { tipo: 'dor', regiao: 'joelhos', intensidadeMinima: 'leve' },
    campo: 'cargaJoelho',
    nivelGatilho: 3,
    status: 'bloquear',
    descricao: 'Dor no joelho hoje: fora as práticas de carga elevada no joelho',
  },
  {
    id: 'SEG-009b',
    gatilho: { tipo: 'dor', regiao: 'joelhos', intensidadeMinima: 'leve' },
    campo: 'cargaJoelho',
    nivelGatilho: 2,
    status: 'adaptar',
    descricao: 'Dor no joelho hoje: adaptar carga no joelho',
  },
  {
    id: 'SEG-R05-lombar',
    gatilho: { tipo: 'dor', regiao: 'lombar', intensidadeMinima: 'leve' },
    campo: 'cargaLombar',
    nivelGatilho: 3,
    status: 'bloquear',
    descricao: 'Dor lombar hoje: fora as práticas de carga lombar elevada',
  },
  {
    id: 'SEG-R05-ombros',
    gatilho: { tipo: 'dor', regiao: 'ombros', intensidadeMinima: 'leve' },
    campo: 'cargaOmbros',
    nivelGatilho: 3,
    status: 'bloquear',
    descricao: 'Dor nos ombros hoje: fora as práticas de carga elevada nos ombros',
  },
  {
    id: 'SEG-R05-punhos',
    gatilho: { tipo: 'dor', regiao: 'punhos', intensidadeMinima: 'leve' },
    campo: 'cargaPunhos',
    nivelGatilho: 3,
    status: 'bloquear',
    descricao: 'Dor nos punhos hoje: fora as práticas de apoio nas mãos',
  },
  {
    id: 'SEG-R05-quadril',
    gatilho: { tipo: 'dor', regiao: 'quadril', intensidadeMinima: 'leve' },
    campo: 'cargaQuadril',
    nivelGatilho: 3,
    status: 'bloquear',
    descricao: 'Dor no quadril hoje: fora as práticas de carga elevada no quadril',
  },
  {
    id: 'SEG-R05-cabeca',
    gatilho: { tipo: 'dor', regiao: 'cabeca', intensidadeMinima: 'leve' },
    campo: 'invertida',
    nivelGatilho: 1,
    status: 'bloquear',
    descricao: 'Dor de cabeça hoje: fora as invertidas',
  },
  // Condições do cadastro.
  {
    id: 'SEG-003',
    gatilho: { tipo: 'condicao', condicao: 'glaucoma' },
    campo: 'invertida',
    nivelGatilho: 1,
    status: 'bloquear',
    descricao: 'Condição ocular: invertidas completas não entram na recomendação automática',
  },
  {
    id: 'SEG-004',
    gatilho: { tipo: 'condicao', condicao: 'tontura' },
    campo: 'mudancaRapidaPosicao',
    nivelGatilho: 2,
    status: 'adaptar',
    descricao: 'Tontura: reduzir transições rápidas',
  },
  {
    id: 'SEG-005',
    gatilho: { tipo: 'condicao', condicao: 'tontura' },
    campo: 'riscoQueda',
    nivelGatilho: 2,
    status: 'bloquear',
    descricao: 'Tontura: fora o conteúdo com risco de queda',
  },
  {
    id: 'SEG-006',
    gatilho: { tipo: 'condicao', condicao: 'hipertensao' },
    campo: 'retencaoRespiratoria',
    nivelGatilho: 1,
    status: 'bloquear',
    descricao: 'Pressão elevada: retenção respiratória não entra na recomendação automática',
  },
  {
    id: 'SEG-006c',
    gatilho: { tipo: 'condicao', condicao: 'cardiacas' },
    campo: 'retencaoRespiratoria',
    nivelGatilho: 1,
    status: 'bloquear',
    descricao: 'Condição cardiovascular: retenção respiratória fora da recomendação automática',
  },
  {
    id: 'SEG-007',
    gatilho: { tipo: 'condicao', condicao: 'hipertensao' },
    campo: 'demandaCardiovascular',
    nivelGatilho: 3,
    status: 'atencao',
    descricao: 'Pressão elevada: reduzir prioridade da demanda cardiovascular alta',
  },
  {
    id: 'SEG-007c',
    gatilho: { tipo: 'condicao', condicao: 'cardiacas' },
    campo: 'demandaCardiovascular',
    nivelGatilho: 3,
    status: 'atencao',
    descricao: 'Condição cardiovascular: reduzir prioridade da demanda alta',
  },
  {
    id: 'SEG-008',
    gatilho: { tipo: 'condicao', condicao: 'gestacao' },
    campo: 'gestacaoNaoRevisada',
    nivelGatilho: 1,
    status: 'bloquear',
    descricao: 'Gestação: somente conteúdo revisado para gestação',
  },
  {
    id: 'SEG-010',
    gatilho: { tipo: 'condicao', condicao: 'cirurgia-recente' },
    campo: 'demandaCardiovascular',
    nivelGatilho: 2,
    status: 'bloquear',
    descricao: 'Cirurgia recente: regra conservadora até orientação profissional',
  },
];

/**
 * Bloco 2 — Estado do dia.
 *
 * A Matriz foi escrita para escalas de 1 a 5; o check-in do app tem três
 * opções por pergunta. A tradução está em `estado.ts`, junto das regras, para
 * ficar visível — e continua pendente de validação do cliente.
 */
const estado: RegraEstado[] = [
  {
    id: 'EST-001',
    descricao: 'Sono ruim',
    efeito: {
      intensidade: -3,
      mobilidade: 2,
      respiracaoCalma: 2,
      yogaNidra: 3,
      relaxamento: 3,
      ativacao: -2,
    },
  },
  { id: 'EST-002', descricao: 'Sono razoável', efeito: {} },
  { id: 'EST-003', descricao: 'Sono bom', efeito: { intensidade: 1, ativacao: 1 } },
  {
    id: 'EST-004',
    descricao: 'Energia baixa',
    efeito: {
      intensidade: -3,
      mobilidade: 1,
      respiracaoCalma: 1,
      yogaNidra: 2,
      relaxamento: 2,
      ativacao: -2,
    },
  },
  {
    id: 'EST-005',
    descricao: 'Energia alta',
    efeito: { intensidade: 2, yogaNidra: -1, relaxamento: -1, ativacao: 3 },
  },
  {
    id: 'EST-006',
    descricao: 'Estresse alto',
    efeito: {
      intensidade: -2,
      mobilidade: 2,
      respiracaoCalma: 3,
      yogaNidra: 3,
      relaxamento: 3,
      ativacao: -2,
    },
  },
  {
    id: 'EST-007',
    descricao: 'Corpo rígido',
    efeito: { intensidade: -1, mobilidade: 4, respiracaoCalma: 1, relaxamento: 1 },
  },
  {
    id: 'EST-008',
    descricao: 'Corpo muito cansado',
    efeito: {
      intensidade: -4,
      mobilidade: 1,
      respiracaoCalma: 2,
      yogaNidra: 3,
      relaxamento: 3,
      ativacao: -3,
    },
  },
  {
    id: 'EST-009',
    descricao: 'Digestão pesada',
    efeito: {
      intensidade: -2,
      mobilidade: 1,
      respiracaoCalma: 1,
      yogaNidra: 1,
      relaxamento: 1,
      ativacao: -1,
    },
  },
  {
    id: 'EST-010',
    descricao: 'Noite',
    efeito: { intensidade: -1, respiracaoCalma: 2, yogaNidra: 3, relaxamento: 3, ativacao: -2 },
  },
  {
    id: 'EST-011',
    descricao: 'Manhã',
    efeito: { intensidade: 1, mobilidade: 1, yogaNidra: -1, ativacao: 2 },
  },
  {
    // Regra nova: humor não existe na Matriz 1.1, entrou no check-in em 18/09.
    // Efeito conservador, inspirado no EST-006. Pendente de validação.
    id: 'EST-012',
    descricao: 'Humor abatido',
    efeito: { intensidade: -1, respiracaoCalma: 2, relaxamento: 2, yogaNidra: 1 },
  },
];

export const CONFIG_V1: EngineConfig = {
  versao: 'v1',
  // Aba 05 da Matriz. Somam 100.
  pesos: {
    estado: 30,
    objetivoPrincipal: 25,
    objetivosSecundarios: 10,
    perfil: 10,
    ayurveda: 10,
    preferencias: 10,
    historico: 5,
  },
  modificadores: {
    continuidade: 10,
    repeticaoOntem: -15,
    repeticaoTresDias: -8,
    fatiaDeDescoberta: 0.15,
  },
  tempo: { tolerancia: 5, aberturaAPartirDe: 60, penalidadeMaxima: 22 },
  seguranca,
  estado,
  demandaMaximaConservadora: 2,
  diasParaPersistencia: 3,
  // Aba 06 — APR-007.
  aprender: { bonusTrilha: 10 },
  // Aba 04 — AYU-002.
  ayurveda: { sinaisParaConfiar: 2 },
  // Aba 08, etapa 9: "Nutrição + digestão + Ayurveda + restrições".
  cozinha: { pesos: { objetivo: 40, digestao: 25, ayurveda: 20, horario: 15 } },
  // Aba 11 — JOR-002 e JOR-001.
  jornada: { sessoesPadrao: 3, janelaDeRevisaoDias: 30 },
  // Aba 06 — APR-001 a APR-008.
  //
  // As janelas traduzem as colunas "Alta" e "Média" de recência, que a Matriz
  // deixou sem número: 30 e 90 dias, aprovados por Leonardo em 26/12/2026.
  aprendizado: {
    janelaAlta: 30,
    janelaMedia: 90,
    historicoMaximo: 90,
    ocorrenciasMinimas: {
      'APR-001': 5,
      'APR-002': 5,
      'APR-003': 5,
      'APR-004': 5,
      'APR-005': 5,
      'APR-006': 3,
      'APR-008': 5,
    },
    toleranciaDaFaixa: 5,
    efeitos: {
      'APR-001': 5,
      'APR-002': -5,
      'APR-003': 4,
      'APR-004': -4,
      'APR-005': 3,
      'APR-006': 2,
      'APR-008': 3,
    },
    tetoDaSoma: 12,
  },
};

/**
 * Lê uma config guardada e devolve uma completa.
 *
 * A `EngineConfig` é persistida desde a F2.2 e vai ser editável no painel
 * (F3.11), então a linha que está no banco é sempre mais velha que o código
 * que a lê: uma seção criada hoje não existe na config gravada no mês
 * passado. Esta função preenche o que falta com `CONFIG_V1` em vez de deixar
 * o motor achar `undefined` no meio de uma conta.
 *
 * O preenchimento é **por seção**, e não só no primeiro nível. Um editor que
 * mandasse `{ pesos: { estado: 40 } }` fazia o espalhamento raso sumir com os
 * outros seis pesos, e `calcularScoreBase` somava `undefined`: o score inteiro
 * virava `NaN`, o `sort` não reordenava nada e a "recomendação" passava a ser
 * o primeiro item do array do catálogo. Falha silenciosa e total — por isso
 * cada objeto aninhado é mesclado, não substituído.
 *
 * Não valida o resto de propósito: conferir se os pesos somam 100 é trabalho
 * do editor do painel, onde há uma pessoa para avisar. Aqui, recusar uma
 * config só deixaria a pessoa sem recomendação nenhuma.
 */
export function lerConfig(parcial: unknown, base: unknown = CONFIG_V1): EngineConfig {
  const lida = comoParcial(parcial);

  // A base também pode vir pela metade — é uma linha de banco, gravada por uma
  // versão anterior do programa. Completá-la primeiro evita que um buraco nela
  // vire um buraco no resultado.
  const sobre = base === CONFIG_V1 ? CONFIG_V1 : lerConfig(base, CONFIG_V1);

  return {
    ...sobre,
    ...lida,
    pesos: { ...sobre.pesos, ...lida.pesos },
    modificadores: { ...sobre.modificadores, ...lida.modificadores },
    tempo: { ...sobre.tempo, ...lida.tempo },
    // Listas são substituídas inteiras, e não mescladas: uma regra de segurança
    // removida no painel precisa sumir, e um merge por índice deixaria a antiga
    // no lugar dela.
    seguranca: lida.seguranca ?? sobre.seguranca,
    estado: lida.estado ?? sobre.estado,
    aprender: { ...sobre.aprender, ...lida.aprender },
    ayurveda: { ...sobre.ayurveda, ...lida.ayurveda },
    cozinha: {
      ...sobre.cozinha,
      ...lida.cozinha,
      pesos: { ...sobre.cozinha.pesos, ...lida.cozinha?.pesos },
    },
    jornada: { ...sobre.jornada, ...lida.jornada },
    aprendizado: {
      ...sobre.aprendizado,
      ...lida.aprendizado,
      ocorrenciasMinimas: {
        ...sobre.aprendizado.ocorrenciasMinimas,
        ...lida.aprendizado?.ocorrenciasMinimas,
      },
      efeitos: { ...sobre.aprendizado.efeitos, ...lida.aprendizado?.efeitos },
    },
  };
}

function comoParcial(valor: unknown): Partial<EngineConfig> {
  if (typeof valor !== 'object' || valor === null) return {};
  return semBuracos(valor as Record<string, unknown>) as Partial<EngineConfig>;
}

/**
 * Tira as chaves que valem `undefined`, em profundidade.
 *
 * Quem chama de fora costuma mandar a classe de um DTO, e a partir do ES2022
 * uma propriedade opcional declarada existe no objeto valendo `undefined`.
 * Espalhá-la por cima da base apagaria o valor que estava gravado: salvar um
 * peso zeraria, calado, tudo que o corpo não mencionou. `null` não entra nesta
 * regra — ele é um valor, e só `undefined` quer dizer "não mandei".
 */
function semBuracos(objeto: Record<string, unknown>): Record<string, unknown> {
  const limpo: Record<string, unknown> = {};

  for (const [chave, valor] of Object.entries(objeto)) {
    if (valor === undefined) continue;

    limpo[chave] =
      valor !== null && typeof valor === 'object' && !Array.isArray(valor)
        ? semBuracos(valor as Record<string, unknown>)
        : valor;
  }

  return limpo;
}
