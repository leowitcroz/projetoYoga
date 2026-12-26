import type { AprendaHoje, AulaDoAcervo, ContextoUsuario, PraticaRecomendada } from '@life/shared';
import type { EngineConfig } from './configuracao.js';
import { foiConcluida } from './historico.js';

/**
 * Etapa 7 da aba 08 — a aula do dia (MOT-15).
 *
 * Não é um ranking com pesos, como a prática: é uma ordem de preferência, e a
 * primeira que der certo ganha. A aba 08 descreve a etapa como "Prática +
 * trilha + interesses → Continuar trilha", e essa ordem tem uma razão: quem
 * começou uma trilha pediu uma sequência, e sequência quebrada no meio é pior
 * do que aula nenhuma.
 *
 *   1. próxima aula da trilha em andamento       → JOR-005
 *   2. aula ligada à prática principal do dia     → APR-007 ("fazer → entender")
 *   3. aula de um tema declarado, a de menor nível → MOT-15
 *   4. nada
 */
export function aprendaHoje(
  contexto: ContextoUsuario,
  aulas: AulaDoAcervo[],
  principal: PraticaRecomendada | undefined,
  config: EngineConfig,
): AprendaHoje | undefined {
  if (aulas.length === 0) return undefined;

  // `bonusTrilha` é o peso que APR-007 dá à aula anterior concluída. Aqui a
  // etapa não pontua — ela escolhe por ordem —, então o número vira o
  // interruptor dessa ordem: zerado no painel (F3.11), a trilha deixa de
  // passar à frente. Um campo editável que não muda nada seria pior do que
  // não existir.
  const trilhaTemPrioridade = config.aprender.bonusTrilha > 0;

  return (
    (trilhaTemPrioridade ? continuarTrilha(contexto, aulas) : undefined) ??
    aulaDaPratica(aulas, principal) ??
    aulaPorTema(contexto, aulas)
  );
}

/**
 * JOR-005 — a próxima aula da trilha em andamento.
 *
 * A trilha é a da entrada mais recente do histórico que tenha `trilhaId`. Mas
 * o ponto em que a pessoa parou **não** é o dessa entrada: é a maior
 * `ordemTrilha` registrada para aquela trilha. O histórico chega ordenado por
 * dia, e dentro do mesmo dia não há ordem nenhuma — duas aulas concluídas na
 * mesma tarde chegam em qualquer sequência. Confiar na primeira entrada fazia
 * a etapa reoferecer a aula que a pessoa acabou de assistir, conforme a ordem
 * em que o banco devolvesse as linhas.
 */
function continuarTrilha(
  contexto: ContextoUsuario,
  aulas: AulaDoAcervo[],
): AprendaHoje | undefined {
  // Só aula concluída diz onde a pessoa parou: a linha do APR-007 na Matriz é
  // "aula anterior **concluída**", e desde o F6.3 a interrupção também chega ao
  // motor. Quem abriu a aula 2 e saiu aos dois minutos continua na aula 2.
  const feitas = contexto.historico.filter(foiConcluida);

  const trilhaId = feitas.find((item) => item.trilhaId !== undefined)?.trilhaId;
  if (!trilhaId) return undefined;

  // `ordemTrilha` pode vir vazio (o banco permite `trilhaId` sem ordem). Essas
  // entradas não dizem onde a pessoa parou, então não entram na conta — antes,
  // tratadas como ordem 0, mandavam a pessoa de volta para a primeira aula.
  const ordens = feitas
    .filter((item) => item.trilhaId === trilhaId && item.ordemTrilha !== undefined)
    .map((item) => item.ordemTrilha!);

  const ondeParou = ordens.length > 0 ? Math.max(...ordens) : 0;

  const seguinte = aulas
    .filter(
      (aula) =>
        aula.trilhaId === trilhaId &&
        aula.ordemTrilha !== undefined &&
        aula.ordemTrilha > ondeParou,
    )
    // A próxima é a de menor ordem entre as que vêm depois — não a última da
    // trilha. Empate pelo id, para a saída não depender da ordem do acervo.
    .sort((a, b) => (a.ordemTrilha ?? 0) - (b.ordemTrilha ?? 0) || a.id.localeCompare(b.id))[0];

  // Trilha terminada, ou trilha que saiu do ar: a pessoa não fica sem aula por
  // isso. Devolver `undefined` aqui faz a escolha cair na regra de baixo.
  if (!seguinte) return undefined;

  return {
    aulaId: seguinte.id,
    motivo: 'A próxima aula da trilha que você começou.',
    regra: 'JOR-005',
  };
}

/** APR-007 — entender o que se acabou de fazer é o aprendizado mais barato. */
function aulaDaPratica(
  aulas: AulaDoAcervo[],
  principal: PraticaRecomendada | undefined,
): AprendaHoje | undefined {
  if (!principal) return undefined;

  const ligada = aulas
    .filter((aula) => aula.praticaRelacionadaId === principal.conteudo.id)
    .sort((a, b) => a.nivel - b.nivel || a.id.localeCompare(b.id))[0];
  if (!ligada) return undefined;

  return {
    aulaId: ligada.id,
    motivo: 'Esta aula fala da prática sugerida para hoje.',
    regra: 'APR-007',
  };
}

/**
 * Minúsculas e sem acento, dos dois lados da comparação de tema.
 *
 * O objetivo do perfil é um slug (`filosofia`), e a fonte provável de `temas` é
 * o tema do curso, que o painel guarda capitalizado (`Filosofia`). Sem isto, a
 * comparação falha justamente no valor que deveria casar — o mesmo problema
 * que `normalizarAlergeno` resolve na etapa 9.
 */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * MOT-15 — os temas são o objetivo principal e os secundários do cadastro.
 *
 * Entre as aulas do tema, a de menor nível: quem está começando num assunto
 * não é servido por uma aula avançada dele, e quem já passou dessa aula vai
 * pegar a seguinte pela trilha, que tem prioridade sobre esta regra.
 */
function aulaPorTema(contexto: ContextoUsuario, aulas: AulaDoAcervo[]): AprendaHoje | undefined {
  const temas = new Set<string>(
    [contexto.perfil.objetivoPrincipal, ...contexto.perfil.objetivosSecundarios]
      .filter((tema): tema is NonNullable<typeof tema> => tema !== undefined)
      .map(normalizar),
  );
  if (temas.size === 0) return undefined;

  const doTema = aulas
    .filter((aula) => aula.temas.some((tema) => temas.has(normalizar(tema))))
    .sort((a, b) => a.nivel - b.nivel || a.id.localeCompare(b.id))[0];
  if (!doTema) return undefined;

  return {
    aulaId: doTema.id,
    motivo: 'Uma aula sobre um assunto que você escolheu acompanhar.',
    regra: 'MOT-15',
  };
}
