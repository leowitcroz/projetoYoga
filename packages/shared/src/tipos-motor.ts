/**
 * Tipos do Motor LIFE, transcritos da Matriz Técnica 1.1.
 *
 * Ficam em `shared` porque a API, o app e o motor falam desta mesma língua.
 * Os IDs das regras (SEG-001, EST-005, PER-003...) são mantidos de propósito:
 * é assim que o código continua rastreável até o documento do cliente.
 */

/** Objetivos do cadastro (PER-001 e PER-002). */
export type Objetivo =
  | 'mobilidade'
  | 'flexibilidade'
  | 'forca'
  | 'estresse'
  | 'sono'
  | 'respiracao'
  | 'meditacao'
  | 'disposicao'
  | 'ayurveda'
  | 'filosofia'
  | 'pratica'
  | 'formacao';

/** Áreas de experiência, avaliadas separadamente (PER-003). */
export type AreaExperiencia =
  'asanas' | 'pranayama' | 'meditacao' | 'nidra' | 'kriyas' | 'filosofia' | 'ayurveda';

/** Escala de experiência por área (PER-003). */
export type NivelExperiencia = 'nunca' | 'basico' | 'regular' | 'experiente';

export type TipoConteudo = 'pratica' | 'aula' | 'audio' | 'receita';

export type Modalidade =
  | 'hatha'
  | 'vinyasa'
  | 'ashtanga'
  | 'restaurativo'
  | 'yin'
  | 'nidra'
  | 'pranayama'
  | 'meditacao'
  | 'mobilidade';

/** Resultado do filtro de segurança (Bloco 1). */
export type StatusSeguranca = 'livre' | 'atencao' | 'adaptar' | 'bloquear';

/**
 * Estado funcional do dia (Documento Mestre, seção 5; MOT-05).
 * É o que resume "como a pessoa está hoje" antes de pontuar as práticas.
 */
export type EstadoFuncional =
  'recuperacao' | 'tensao' | 'ativacao' | 'disponibilidade' | 'desaceleracao';

/** As seis dimensões que o estado do dia modula (aba 02 da Matriz). */
export interface PerfilDeEfeito {
  intensidade: number;
  mobilidade: number;
  respiracaoCalma: number;
  yogaNidra: number;
  relaxamento: number;
  ativacao: number;
}

/** Ficha do conteúdo (aba 07 da Matriz). */
export interface Conteudo {
  id: string;
  titulo: string;
  tipo: TipoConteudo;
  modalidade: Modalidade;
  duracaoMin: number;
  /** 1 introdutório → 5 especializado. Separado da demanda física. */
  nivelTecnico: 1 | 2 | 3 | 4 | 5;
  /** 1 muito baixa → 5 muito alta. */
  demandaFisica: 1 | 2 | 3 | 4 | 5;
  /** Área de experiência exigida, para o filtro de nível (PER-003). */
  area: AreaExperiencia;
  /**
   * Imagem de capa, escolhida pelo professor no painel. Sem ela, o app desenha
   * uma capa a partir da modalidade — nunca um retângulo vazio.
   */
  capaUrl?: string;
  /** Quem conduz a prática, como aparece para o aluno. */
  professor?: string;
  /** Objetivos atendidos, com peso relativo (0 a 5). */
  objetivos: Partial<Record<Objetivo, number>>;
  /** O quanto a prática entrega de cada dimensão do estado do dia (0 a 5). */
  caracteristicas: PerfilDeEfeito;

  // Campos de segurança (Bloco 1). Ausente = 0 / falso.
  cargaCervical?: 0 | 1 | 2 | 3;
  cargaJoelho?: 0 | 1 | 2 | 3;
  cargaLombar?: 0 | 1 | 2 | 3;
  cargaOmbros?: 0 | 1 | 2 | 3;
  cargaPunhos?: 0 | 1 | 2 | 3;
  cargaQuadril?: 0 | 1 | 2 | 3;
  riscoQueda?: 0 | 1 | 2 | 3;
  demandaCardiovascular?: 0 | 1 | 2 | 3;
  mudancaRapidaPosicao?: 0 | 1 | 2 | 3;
  invertida?: boolean;
  retencaoRespiratoria?: boolean;
  /** Conteúdo revisado para gestação (SEG-008). */
  revisadoParaGestacao?: boolean;
  /**
   * Conteúdo feito para um público específico. Quem não é desse público não
   * recebe: uma aula para gestantes não serve para quem não está grávida.
   */
  publicoEspecifico?: 'gestacao';
  /**
   * Prática que pede estômago vazio — invertidas, torções profundas,
   * compressões abdominais (CTX-001). Faz o motor perguntar sobre refeição
   * recente, mas só quando a resposta mudar a escolha.
   */
  sensivelAposRefeicao?: boolean;
  /** Existe versão adaptada aprovada para usar no lugar (SEG-002). */
  temVersaoAdaptada?: boolean;

  ayurvedaTags?: Partial<Record<'vata' | 'pitta' | 'kapha', number>>;
  trilhaId?: string;
  ordemTrilha?: number;

  /** Só conteúdo aprovado entra na recomendação automática (MOT-02). */
  aprovado: boolean;
}

// --- Check-in do dia (CHK-01) ---

export type RespostaSono = 'ruim' | 'razoavel' | 'bom';
export type RespostaEnergia = 'baixa' | 'media' | 'alta';
export type RespostaCorpo = 'cansado' | 'normal' | 'disposto';
export type RespostaDor = 'nenhuma' | 'leve' | 'forte';
export type RespostaEstresse = 'tranquilo' | 'um-pouco-alto' | 'alto';
export type RespostaDigestao = 'pesada' | 'normal' | 'leve';
export type RespostaHumor = 'abatido' | 'oscilando' | 'equilibrado';

/** Onde dói, quando há dor (CHK-03). */
export type RegiaoDaDor =
  'lombar' | 'cervical' | 'ombros' | 'joelhos' | 'quadril' | 'punhos' | 'cabeca' | 'outra';

export interface Checkin {
  sono: RespostaSono;
  energia: RespostaEnergia;
  corpo: RespostaCorpo;
  dor: RespostaDor;
  regiaoDaDor?: RegiaoDaDor;
  estresse: RespostaEstresse;
  digestao: RespostaDigestao;
  humor: RespostaHumor;
  /** Minutos disponíveis hoje. */
  tempo: number;
  /**
   * Resposta da pergunta adaptativa sobre refeição recente (CTX-001).
   * `undefined` = ainda não foi perguntado.
   */
  refeicaoRecente?: boolean;
}

// --- Contexto do usuário ---

/** Condições marcadas no passo 3 do cadastro (ONB-04). */
export type CondicaoDeSaude =
  | 'cardiacas'
  | 'respiratorios'
  | 'diabetes'
  | 'hipertensao'
  | 'articulares'
  | 'gastrointestinais'
  | 'ansiedade'
  | 'glaucoma'
  | 'gestacao'
  | 'tontura'
  | 'cirurgia-recente'
  | 'outras';

export interface PerfilUsuario {
  objetivoPrincipal?: Objetivo;
  objetivosSecundarios: Objetivo[];
  experiencia: Partial<Record<AreaExperiencia, NivelExperiencia>>;
  /** Modalidades preferidas (PER-004). */
  modalidadesPreferidas: Modalidade[];
  constituicao?: 'vata' | 'pitta' | 'kapha';
  estadoAyurvedico?: 'equilibrio' | 'leve' | 'evidente';
  /**
   * Sessões por semana que a pessoa quer fazer (JOR-002).
   *
   * Opcional porque o onboarding ainda não pergunta: a decisão de 23/12 foi
   * usar o padrão da config até o ONB-06 ganhar a pergunta, na Fase 4.
   */
  frequenciaDesejada?: number;
}

export interface SaudeUsuario {
  /** Sem consentimento de saúde o motor entra em modo conservador (MOT-12). */
  consentida: boolean;
  condicoes: CondicaoDeSaude[];
  /**
   * Alergias e intolerâncias declaradas no passo 6 (ONB-06, COZ-01).
   *
   * Mora em `SaudeUsuario`, e não no perfil, porque alergia é dado de saúde:
   * fica sob a mesma regra de nunca aparecer em log nem em rota do painel.
   * Obrigatório, com lista vazia por padrão — "não perguntei ainda" e "não
   * tem alergia" dão no mesmo para a etapa 9, que é um filtro de exclusão.
   */
  alergias: string[];
}

/** Um dia já praticado, usado pelos modificadores (MOT-07). */
/**
 * As oito regras de aprendizado da aba 06 da Matriz (MOT-20).
 *
 * Aparecem como `regra` no modificador aplicado, e por isso chegam inteiras
 * até a auditoria da recomendação (MOT-10): quem olha o registro de um dia
 * consegue dizer qual padrão observado pesou naquele ranking.
 */
export type AprId =
  'APR-001' | 'APR-002' | 'APR-003' | 'APR-004' | 'APR-005' | 'APR-006' | 'APR-007' | 'APR-008';

/**
 * As regras cujo peso a config carrega.
 *
 * APR-007 fica de fora: o efeito dele (+10) é o `aprender.bonusTrilha`, que
 * existe desde a F1.14 e é quem aplica a regra. Repetir o número aqui daria
 * duas fontes para o mesmo peso, livres para divergir.
 */
export type AprPonderada = Exclude<AprId, 'APR-007'>;

/**
 * Uma prática que a pessoa já fez, como o motor a recebe.
 *
 * Os campos depois de `ordemTrilha` chegaram na Fase 6 e são **todos
 * opcionais**: histórico montado por uma versão anterior da API continua
 * válido, e nenhuma regra de aprendizado dispara sem o seu sinal.
 */
export interface PraticaRealizada {
  conteudoId: string;
  /** Data no formato AAAA-MM-DD. */
  dia: string;
  trilhaId?: string;
  ordemTrilha?: number;

  /**
   * O que a pessoa fez com a prática (PRA-06).
   *
   * Ausente quer dizer concluída: até a Fase 6 o histórico só trazia
   * conclusões, e quem lê precisa continuar entendendo essas linhas.
   */
  evento?: 'CONCLUIDA' | 'INTERROMPIDA' | 'REPETIDA' | 'TROCADA';
  /** Duração da prática no catálogo. APR-001 e APR-002. */
  duracaoMin?: number;
  /** APR-005 — metade do sinal de "gostei". */
  modalidade?: Modalidade;
  /** APR-005 — a outra metade. */
  professor?: string;
  /** APR-005 — o "gostei" do feedback pós-prática (PRA-05). */
  gostou?: boolean;
  /** APR-003 e APR-004 — a direção que o corpo pediu. */
  intensidadePercebida?: 'leve-demais' | 'na-medida' | 'pesada-demais';
  /** APR-008 — como a pessoa se sentiu em relação a antes. */
  comparacao?: 'melhor' | 'igual' | 'pior';
  /**
   * O que a prática entrega em cada dimensão, copiado do catálogo.
   *
   * APR-008 atua "nas características da prática" (aba 06), e sem elas o
   * feedback de melhor/pior não teria em que se prender: sobraria o conteúdo
   * exato, e a regra só valeria para quem repetisse a mesma aula cinco vezes.
   */
  caracteristicas?: PerfilDeEfeito;
  /** Hora local de quem praticou, 0 a 23. Observação de horário do EU-02. */
  hora?: number;
}

/**
 * O check-in semanal de Ayurveda (AYV-02).
 *
 * Pergunta só o que o diário não sabe: apetite, intestino e os sinais que a
 * pessoa reconhece em si. Sono e energia ficam de fora de propósito — o
 * check-in diário já os pergunta, e guardá-los de novo aqui criaria duas
 * respostas para a mesma coisa, com datas diferentes.
 *
 * É dado de saúde: só entra no contexto com consentimento ativo (PRIV-01).
 */
export interface CheckinSemanalAyurveda {
  /** Semana ISO, "AAAA-Www". */
  semana: string;
  apetite: 'irregular' | 'normal' | 'intensa';
  intestino: 'ressecado' | 'normal' | 'solto';
  /** Sinais predominantes da semana. Lista vazia = nenhum deles. */
  sinais: SinalSemanal[];
}

/**
 * Os sinais que o questionário semanal oferece.
 *
 * Fechada no que o motor sabe ler (AYU-004 e AYU-005): oferecer uma opção que
 * não muda nada seria perguntar por perguntar.
 */
export type SinalSemanal = 'calor' | 'azia';

/**
 * O que o motor observou na jornada de quem pratica (EU-02).
 *
 * São dados, não frases: `{ id: 'OBS-horario', valor: 'noite' }`, e quem
 * escreve "você tem praticado mais à noite" é a tela. A mesma divisão da
 * camada de jornada, pela mesma razão: as regras de linguagem da seção 9
 * — nunca afirmar causa, nunca cobrar — ficam verificáveis num lugar só.
 */
export type ObservacaoId =
  'OBS-duracao' | 'OBS-horario' | 'OBS-modalidade' | 'OBS-constancia' | 'OBS-retomada';

export interface ObservacaoDaJornada {
  id: ObservacaoId;
  /** O valor observado: '20-30', 'noite', 'yin', um número de dias. */
  valor: string;
  /**
   * Quantas práticas sustentam a observação.
   *
   * Não vai cru para a tela: "você concluiu 9" é placar, e a seção 9 pede
   * convite. Serve para a tela ordenar e para o teste conferir o mínimo.
   */
  ocorrencias: number;
}

export interface ContextoUsuario {
  perfil: PerfilUsuario;
  saude: SaudeUsuario;
  checkin: Checkin;
  /** Do mais recente para o mais antigo. */
  historico: PraticaRealizada[];
  /** Sintomas repetidos em check-ins seguidos (SEG-R03). */
  diasSeguidosComDor?: number;
  /** O check-in semanal de Ayurveda da semana do dia pedido (AYV-02). */
  ayurvedaSemanal?: CheckinSemanalAyurveda;
}

// --- Saída ---

/** Por que um candidato foi excluído, com o ID da regra que o excluiu. */
export interface Exclusao {
  conteudoId: string;
  regra: string;
  motivo: string;
}

export interface PontuacaoPorCriterio {
  estado: number;
  objetivoPrincipal: number;
  objetivosSecundarios: number;
  perfil: number;
  ayurveda: number;
  preferencias: number;
  historico: number;
}

export interface ModificadorAplicado {
  regra: string;
  pontos: number;
  motivo: string;
}

export interface Candidato {
  conteudo: Conteudo;
  statusSeguranca: StatusSeguranca;
  criterios: PontuacaoPorCriterio;
  scoreBase: number;
  modificadores: ModificadorAplicado[];
  scoreFinal: number;
}

/** Tudo o que o motor levou em conta, para conferência humana (MOT-10). */
export interface Auditoria {
  versaoConfig: string;
  estadoFuncional: EstadoFuncional;
  modoConservador: boolean;
  totalNoCatalogo: number;
  candidatosConsiderados: number;
  exclusoes: Exclusao[];
  ranking: Candidato[];
  /** Sinal de alerta que interrompeu o fluxo (SEG-R04), se houver. */
  alerta?: string;
  /** Aviso de sintoma persistente (SEG-R03), se houver. */
  persistencia?: string;
  /** Preenchido quando não havia prática do tamanho pedido (MOT-03). */
  ajusteDeTempo?: string;
}

export interface PraticaRecomendada {
  conteudo: Conteudo;
  scoreFinal: number;
  /** Texto para a pessoa, montado por template (MOT-09). */
  explicacao: string;
}

/**
 * Pergunta que o motor faz só quando a resposta muda a decisão (MOT-18).
 *
 * Perguntar por perguntar alonga o check-in sem melhorar a recomendação; por
 * isso cada pergunta carrega o motivo pelo qual ela importa hoje.
 */
export interface PerguntaPendente {
  id: 'refeicao-recente';
  pergunta: string;
  explicacao: string;
  opcoes: { valor: boolean; rotulo: string }[];
}

export interface ResultadoDia {
  /** `undefined` quando nada sobrou depois dos filtros. */
  principal?: PraticaRecomendada;
  /** Natureza diferente da principal (MOT-08). */
  alternativa?: PraticaRecomendada;
  estadoFuncional: EstadoFuncional;
  /** Mensagem de segurança que a pessoa precisa ler antes de praticar. */
  aviso?: string;
  /** MOT-18 — o motor quer saber mais uma coisa antes de decidir. */
  perguntaPendente?: PerguntaPendente;
  /**
   * Etapas 7, 8 e 9 e a camada de jornada. Opcionais de propósito: quem chama
   * `recomendarDia` sem acervo continua recebendo exatamente o que recebia
   * antes, e só paga pelas etapas novas quem manda os dados delas.
   */
  aprendaHoje?: AprendaHoje;
  ayurvedaHoje?: AyurvedaHoje;
  cozinhaHoje?: CozinhaHoje;
  jornada?: Jornada;
  /**
   * "Explore algo novo" (HOME-06).
   *
   * De modalidade diferente da principal e da alternativa. A
   * `fatiaDeDescoberta` dos modificadores empurra o score de quem a pessoa
   * nunca praticou, mas esse empurrão se dissolve no ranking: sem este campo,
   * nada na resposta dizia qual item era o de descobrir. `undefined` quando o
   * catálogo não tem uma terceira natureza para oferecer.
   */
  descoberta?: PraticaRecomendada;
  /**
   * CTX-004 — a pessoa já concluiu alguma prática hoje (HOME-05).
   *
   * Sai do próprio `historico`, não de um campo novo no contexto: a
   * informação já estava lá, e duplicá-la deixaria as duas podendo divergir.
   */
  jaPraticouHoje: boolean;
  auditoria: Auditoria;
}

// --- Acervo das etapas 7, 8 e 9 (aba 08 da Matriz) ---

/**
 * O que o motor precisa saber de uma aula para escolher a do dia (MOT-15).
 *
 * É menos do que a ficha completa do conteúdo porque a etapa 7 não pontua
 * aula: ela segue uma ordem de preferência. Pedir a ficha inteira obrigaria
 * quem chama a carregar campos que ninguém lê.
 */
export interface AulaDoAcervo {
  id: string;
  /**
   * Trilha da aula, **no mesmo vocabulário do histórico de práticas**.
   *
   * A etapa 7 compara este campo com `PraticaRealizada.trilhaId`, que vem de
   * `Content.trilhaId` → `Track`. No banco de hoje, porém, `Lesson` pertence a
   * `Course` (campos `cursoId` e `ordem`) e `Course` não pertence a nenhuma
   * `Track`: quem montar o acervo precisa resolver essa tradução, senão a
   * comparação nunca casa e o JOR-005 não dispara. Pendência registrada no SDD,
   * junto do F1.14.
   */
  trilhaId?: string;
  ordemTrilha?: number;
  /**
   * Assuntos da aula, comparados com os objetivos do cadastro (`Objetivo`).
   *
   * A comparação é feita sem acento e sem caixa, porque a fonte provável é o
   * tema do curso, que o painel guarda capitalizado ("Filosofia"), enquanto o
   * objetivo é um slug ("filosofia"). Ainda assim, só casam os assuntos que
   * existem nos dois vocabulários — "Clássicos" não é um `Objetivo`.
   */
  temas: string[];
  /**
   * Prática a que esta aula se liga, se houver (etapa 7: "fazer → entender").
   *
   * **Sem fonte no banco de hoje:** não existe ligação `Lesson → Content`. Até
   * ela existir, o APR-007 não dispara. Pendência registrada no SDD.
   */
  praticaRelacionadaId?: string;
  nivel: number;
}

/** Orientação ayurvédica do acervo, para a etapa 8 (MOT-16). */
export interface OrientacaoDoAcervo {
  id: string;
  /** `vata`, `pitta`, `kapha` ou `geral`. */
  dosha: string;
  /** Sinais AYU que esta orientação atende, por ID: ['AYU-003', 'AYU-007']. */
  sinais: string[];
}

/** Receita do acervo, para a etapa 9 (MOT-17). */
export interface ReceitaDoAcervo {
  id: string;
  /** Minúsculas e sem acento, como `normalizarAlergeno` devolve. */
  alergenos: string[];
  objetivos: Partial<Record<Objetivo, number>>;
  /** 'leve' | 'media' | 'pesada' — peso para a digestão do dia. */
  digestao: string;
  doshas: string[];
  /** 'manha' | 'tarde' | 'noite'; vazio = serve a qualquer hora. */
  horarios: string[];
}

/**
 * O que o chamador oferece ao motor além do catálogo de práticas.
 *
 * Tudo opcional: cada etapa que não recebe o seu acervo simplesmente não
 * acontece, em vez de quebrar.
 */
export interface AcervoDoDia {
  /**
   * Aulas candidatas — **só as que a pessoa ainda não concluiu**.
   *
   * A etapa 7 não sabe o que já foi assistido: `ContextoUsuario.historico` são
   * práticas (`conteudoId`), não aulas, e quem guarda a conclusão de aula é o
   * `LessonEvent`, do lado da API. Mandar o acervo inteiro faz a etapa devolver
   * a mesma aula todo dia, para sempre. Filtrar é responsabilidade de quem
   * chama, e está dito aqui porque o compilador não tem como cobrar.
   */
  aulas?: AulaDoAcervo[];
  orientacoes?: OrientacaoDoAcervo[];
  receitas?: ReceitaDoAcervo[];
}

/** Etapa 7 — a aula do dia (MOT-15). */
export interface AprendaHoje {
  aulaId: string;
  /** Frase curta para a tela, na linguagem da seção 9. */
  motivo: string;
  /** ID da regra que escolheu esta aula: 'JOR-005', 'APR-007' ou 'MOT-15'. */
  regra: string;
}

/** Etapa 8 — a leitura ayurvédica do dia (MOT-16). */
export interface AyurvedaHoje {
  orientacaoId: string;
  /**
   * Quantos sinais concordantes sustentam a leitura. É contagem inteira, não
   * porcentagem: AYU-001 manda "evitar precisão matemática falsa".
   */
  confianca: number;
}

/** Etapa 9 — as receitas do dia (MOT-17). */
export interface CozinhaHoje {
  receitaIds: string[];
  /**
   * Quantas receitas saíram pela alergia, para a tela poder avisar que
   * escondeu coisas. É contagem, e não a lista de ids: devolver *quais*
   * receitas a pessoa não pode comer é dado de saúde saindo sem necessidade.
   */
  excluidasPorAlergia: number;
}

/** Camada de jornada — o plano por trás do dia (MOT-19, JOR-001 a JOR-006). */
export interface Jornada {
  /** JOR-001 — vem do perfil e o check-in do dia não apaga. */
  objetivoEstrategico?: Objetivo;
  sessoesPorSemana: number;
  sessoesFeitasNaSemana: number;
  /** JOR-004 — dia de trocar a sessão sem abandonar o programa. */
  emRecuperacao: boolean;
  /** IDs das regras JOR aplicadas, para a auditoria. */
  regras: string[];
}
