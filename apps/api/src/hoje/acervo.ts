import { normalizarAlergeno } from '@life/motor';
import type { AcervoDoDia, Objetivo } from '@life/shared';
import type { PrismaService } from '../prisma/prisma.service.js';

/**
 * O acervo que o `/hoje` entrega ao motor (etapas 7, 8 e 9 da aba 08).
 *
 * Até agora `recomendarDia` era chamado sem ele, e as três etapas — mais a
 * camada de jornada — nunca rodavam em produção, apesar de construídas e
 * testadas na Fase 1. Sem o acervo, o HOME-04 não tem o que mostrar.
 *
 * **Nem tudo que o motor aceita existe no banco de hoje.** Três campos ficam
 * vazios, e cada um faz uma parte do motor recuar em vez de quebrar:
 *
 * - `AulaDoAcervo.trilhaId` e `.praticaRelacionadaId` — `Lesson` pertence a
 *   `Course`, e `Course` não pertence a nenhuma `Track`; não há ligação
 *   `Lesson → Content`. Sem eles, JOR-005 e APR-007 não disparam, e a etapa 7
 *   escolhe por tema e nível. Pendência já registrada no tipo, em `shared`.
 * - `OrientacaoDoAcervo.sinais` — `AyurvedaGuidance` não tem a coluna. A
 *   confiança da etapa 8 **não depende dela**: ela conta os sinais do
 *   check-in. O que se perde é o desempate entre duas orientações do mesmo
 *   dosha.
 * - `ReceitaDoAcervo.digestao` e `.doshas` — `Recipe` não tem as colunas. A
 *   etapa 9 pontua por objetivo e filtra alérgeno, que é o que mais importa.
 */
export interface LinhasDoAcervo {
  aulas: { id: string; curso: { tema: string; nivel: number } | null }[];
  orientacoes: { id: string; dosha: string }[];
  receitas: {
    id: string;
    alergenos: string[];
    objetivos: { objetivo: { slug: string } }[];
  }[];
}

/** Sem peso por objetivo no banco, uma ligação declarada no painel vale o máximo. */
const PESO_DE_OBJETIVO_LIGADO = 5;

/** A tradução pura, sem banco: é aqui que estão os casos de borda. */
export function traduzirAcervo(linhas: LinhasDoAcervo): AcervoDoDia {
  return {
    aulas: linhas.aulas.map((aula) => ({
      id: aula.id,
      temas: aula.curso ? [aula.curso.tema] : [],
      nivel: aula.curso?.nivel ?? 1,
    })),

    orientacoes: linhas.orientacoes.map((orientacao) => ({
      id: orientacao.id,
      dosha: orientacao.dosha,
      sinais: [],
    })),

    receitas: linhas.receitas.map((receita) => ({
      id: receita.id,
      // O motor compara com `normalizarAlergeno`: "Glúten" do painel contra
      // "gluten" do perfil precisa casar, senão o filtro que não negocia
      // (COZ-01) deixa passar o que a pessoa não pode comer.
      alergenos: receita.alergenos.map(normalizarAlergeno),
      objetivos: Object.fromEntries(
        receita.objetivos.map((ligacao) => [ligacao.objetivo.slug, PESO_DE_OBJETIVO_LIGADO]),
      ) as Partial<Record<Objetivo, number>>,
      digestao: '',
      doshas: [],
      horarios: [],
    })),
  };
}

/**
 * Lê o acervo do banco e traduz.
 *
 * As aulas saem **sem as que a pessoa já concluiu**: a etapa 7 não lê
 * histórico de aula (`ContextoUsuario.historico` são práticas), e quem guarda
 * a conclusão é o `LessonEvent`. Sem este filtro, o "Aprenda hoje" trava na
 * mesma aula para sempre — está dito no tipo, em `shared`, porque o
 * compilador não tem como cobrar.
 */
export async function montarAcervo(prisma: PrismaService, userId: string): Promise<AcervoDoDia> {
  // A linha de `LessonEvent` só nasce quando a pessoa conclui a aula
  // (`aprender.service.ts:167`), e desmarcar a apaga. A existência da linha
  // é o sinal: não há `concluidaEm` nulo para filtrar.
  const concluidas = await prisma.lessonEvent.findMany({
    where: { userId },
    select: { lessonId: true },
  });

  const [aulas, orientacoes, receitas] = await Promise.all([
    prisma.lesson.findMany({
      where: {
        id: { notIn: concluidas.map((evento) => evento.lessonId) },
        curso: { status: 'APROVADO' },
      },
      select: { id: true, curso: { select: { tema: true, nivel: true } } },
    }),
    prisma.ayurvedaGuidance.findMany({
      where: { ativo: true, status: 'APROVADO' },
      select: { id: true, dosha: true },
    }),
    prisma.recipe.findMany({
      where: { status: 'APROVADO' },
      select: {
        id: true,
        alergenos: true,
        objetivos: { select: { objetivo: { select: { slug: true } } } },
      },
    }),
  ]);

  return traduzirAcervo({ aulas, orientacoes, receitas });
}
