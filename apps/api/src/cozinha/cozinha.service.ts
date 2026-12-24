import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { FiltrosDeReceitasDto } from './dto/filtros-de-receitas.dto.js';

/** O que a lista mostra. O preparo e os dois blocos só vão no detalhe. */
const RESUMO_DA_RECEITA = {
  id: true,
  titulo: true,
  subtitulo: true,
  imagemUrl: true,
  tempoMin: true,
  dificuldade: true,
  destaqueTag: true,
  categoria: { select: { slug: true, nome: true, icone: true } },
  objetivos: { select: { objetivo: { select: { slug: true, nome: true } } } },
} as const;

/**
 * A receita sai do banco com a categoria aninhada e os objetivos numa tabela
 * de ligação. O app não precisa saber disso: para ele, categoria é um slug e
 * objetivos é uma lista de slugs, como sempre foi.
 */
function achatar<
  T extends {
    categoria: { slug: string; nome: string };
    objetivos: { objetivo: { slug: string } }[];
  },
>(receita: T) {
  const { categoria, objetivos, ...resto } = receita;
  return {
    ...resto,
    categoria: categoria.slug,
    categoriaNome: categoria.nome,
    objetivos: objetivos.map((ligacao) => ligacao.objetivo.slug),
  };
}

/**
 * A Cozinha (COZ-01, COZ-02).
 *
 * A regra que atravessa tudo aqui é o COZ-01: **receita com alérgeno da
 * pessoa não aparece.** Não é ordenação, é exclusão — ela sai da lista, e não
 * vai para o fim dela.
 *
 * Com uma ressalva deliberada: a pessoa pode ligar "mostrar receitas com meus
 * alérgenos". Esconder sem dizer nada deixaria a lista menor sem explicação,
 * e quem cozinha para a família tem motivo legítimo para ver a receita que
 * não vai comer. Ligado o botão, elas voltam — sempre com o selo na lista e o
 * banner no detalhe, nunca caladas.
 *
 * O detalhe nunca esconde: quem chegou nele já escolheu, por filtro ou por
 * endereço guardado. O que ele faz é avisar antes de qualquer ingrediente.
 */
@Injectable()
export class CozinhaService {
  constructor(private readonly prisma: PrismaService) {}

  /** O que a pessoa não pode comer (ONB-06). */
  private async alergenosDe(usuarioId: string): Promise<string[]> {
    const perfil = await this.prisma.onboardingProfile.findUnique({
      where: { userId: usuarioId },
      select: { alergias: true },
    });
    return perfil?.alergias ?? [];
  }

  /** As receitas que a pessoa guardou, para marcar o coração na lista. */
  private async salvasDe(usuarioId: string): Promise<Set<string>> {
    const salvas = await this.prisma.savedRecipe.findMany({
      where: { userId: usuarioId },
      select: { recipeId: true },
    });
    return new Set(salvas.map((item) => item.recipeId));
  }

  async listarReceitas(usuarioId: string, filtros: FiltrosDeReceitasDto) {
    const [alergenos, salvas] = await Promise.all([
      this.alergenosDe(usuarioId),
      this.salvasDe(usuarioId),
    ]);

    // ADM-07: a aba só mostra o que o master aprovou. O rascunho do professor
    // fica no painel.
    const where: Record<string, unknown> = { status: 'APROVADO' };
    if (filtros.categoria) {
      await this.conferirTermo('categoria', filtros.categoria);
      where.categoria = { slug: filtros.categoria };
    }
    if (filtros.objetivo) {
      await this.conferirTermo('objetivo', filtros.objetivo);
      where.objetivos = { some: { objetivo: { slug: filtros.objetivo } } };
    }
    if (filtros.destaque) where.destaqueHoje = true;
    if (filtros.busca) {
      where.OR = [
        { titulo: { contains: filtros.busca, mode: 'insensitive' } },
        { subtitulo: { contains: filtros.busca, mode: 'insensitive' } },
      ];
    }

    // COZ-01: por padrão a receita com alérgeno da pessoa sai da lista, e não
    // vai para o fim dela. `comAlergenos` é a pessoa dizendo que quer vê-las
    // mesmo assim — aí elas voltam, sempre com o aviso em cima.
    const escondendo = alergenos.length > 0 && !filtros.comAlergenos;
    if (escondendo) where.NOT = { alergenos: { hasSome: alergenos } };

    const receitas = await this.prisma.recipe.findMany({
      where,
      orderBy: [{ destaqueHoje: 'desc' }, { tempoMin: 'asc' }, { titulo: 'asc' }],
      take: 100,
      select: { ...RESUMO_DA_RECEITA, alergenos: true },
    });

    return {
      /** Quantas sumiram por causa das alergias, para a tela poder dizer. */
      escondidas: escondendo ? await this.contarEscondidas(where, alergenos) : 0,
      temAlergias: alergenos.length > 0,
      receitas: receitas.map((receita) => ({
        ...achatar(receita),
        salva: salvas.has(receita.id),
        alergenosEmConflito: receita.alergenos.filter((item) => alergenos.includes(item)),
      })),
    };
  }

  /**
   * Filtro por termo que não existe é erro de quem chamou, não lista vazia.
   *
   * Termo desativado conta como inexistente: a equipe o aposentou, e devolver
   * as receitas dele faria o filtro sumido continuar valendo por link.
   */
  private async conferirTermo(tipo: 'categoria' | 'objetivo', slug: string) {
    const existe =
      tipo === 'categoria'
        ? await this.prisma.recipeCategory.findFirst({ where: { slug, ativo: true } })
        : await this.prisma.recipeObjective.findFirst({ where: { slug, ativo: true } });
    if (!existe) throw new BadRequestException(`${tipo} inválida: ${slug}`);
  }

  /** Quantas a regra de alergia tirou da lista que a pessoa pediu. */
  private async contarEscondidas(
    where: Record<string, unknown>,
    alergenos: string[],
  ): Promise<number> {
    const { NOT, ...semRegra } = where;
    void NOT;
    return this.prisma.recipe.count({
      where: { ...semRegra, alergenos: { hasSome: alergenos } },
    });
  }

  async detalharReceita(id: string, usuarioId: string) {
    const [alergenos, salvas] = await Promise.all([
      this.alergenosDe(usuarioId),
      this.salvasDe(usuarioId),
    ]);

    const receita = await this.prisma.recipe.findFirst({
      where: { id, status: 'APROVADO' },
      include: {
        categoria: { select: { slug: true, nome: true, icone: true } },
        objetivos: { select: { objetivo: { select: { slug: true, nome: true } } } },
      },
    });
    if (!receita) throw new NotFoundException('Receita não encontrada');

    // O detalhe não some: quem chegou aqui já escolheu ver, seja por ter
    // ligado o filtro, seja por um endereço guardado. O que não pode é abrir
    // sem avisar — daí o banner, montado a partir daqui.
    return {
      ...achatar(receita),
      salva: salvas.has(receita.id),
      alergenosEmConflito: receita.alergenos.filter((item) => alergenos.includes(item)),
    };
  }

  /** COZ-03: guardar e desguardar com o mesmo toque. */
  async alternarSalva(id: string, usuarioId: string) {
    const receita = await this.prisma.recipe.findFirst({
      where: { id, status: 'APROVADO' },
      select: { id: true },
    });
    if (!receita) throw new NotFoundException('Receita não encontrada');

    const salva = await this.prisma.savedRecipe.findUnique({
      where: { userId_recipeId: { userId: usuarioId, recipeId: id } },
      select: { id: true },
    });

    if (salva) {
      await this.prisma.savedRecipe.delete({ where: { id: salva.id } });
      return { salva: false };
    }

    await this.prisma.savedRecipe.create({ data: { userId: usuarioId, recipeId: id } });
    return { salva: true };
  }

  /** Minhas Receitas (COZ-03), da mais recente para a mais antiga. */
  async receitasSalvas(usuarioId: string) {
    const alergenos = await this.alergenosDe(usuarioId);

    const salvas = await this.prisma.savedRecipe.findMany({
      where: { userId: usuarioId },
      orderBy: { criadoEm: 'desc' },
      select: { receita: { select: { ...RESUMO_DA_RECEITA, alergenos: true } } },
    });

    // O que a pessoa guardou continua guardado mesmo que ela passe a ter
    // alergia depois: tirar da lista sem dizer nada seria perder a receita
    // dela. O aviso aparece, a receita fica.
    return salvas.map(({ receita }) => ({
      ...achatar(receita),
      salva: true,
      alergenosEmConflito: receita.alergenos.filter((item) => alergenos.includes(item)),
    }));
  }

  /** As categorias que o app mostra: só as ativas, na ordem escolhida. */
  categorias() {
    return this.prisma.recipeCategory.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
      select: { id: true, nome: true, slug: true, icone: true },
    });
  }

  objetivos() {
    return this.prisma.recipeObjective.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
      select: { id: true, nome: true, slug: true, icone: true },
    });
  }

  listarEnsinos() {
    return this.prisma.kitchenLesson.findMany({
      orderBy: { titulo: 'asc' },
      select: {
        id: true,
        titulo: true,
        resumo: true,
        imagemUrl: true,
        tempoLeituraMin: true,
        categoria: true,
      },
    });
  }

  async detalharEnsino(id: string) {
    const ensino = await this.prisma.kitchenLesson.findUnique({ where: { id } });
    if (!ensino) throw new NotFoundException('Conteúdo não encontrado');
    return ensino;
  }
}
