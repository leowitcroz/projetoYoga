import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  EdicaoDeTermoDaCozinhaDto,
  TermoDaCozinhaDto,
} from './dto/taxonomia-da-cozinha.dto.js';

/** `Café da manhã` → `cafe-da-manha`. */
export function paraSlug(nome: string) {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

const CAMPOS = { id: true, nome: true, slug: true, icone: true, ordem: true, ativo: true } as const;

/**
 * Categorias e objetivos das receitas (COZ-04).
 *
 * Eram lista fixa no código: para a equipe criar "Pré-treino" era preciso um
 * deploy. Agora vivem no banco, e três cuidados sustentam isso:
 *
 *  - **o slug nasce do nome**, nunca é digitado. É ele que o app manda no
 *    filtro, então divergir do nome só criaria confusão;
 *  - **nome repetido é recusado sem olhar maiúsculas nem acento.** "Chás" e
 *    "chas" viram o mesmo slug, e duas linhas com o mesmo slug não cabem;
 *  - **apagar o que está em uso é recusado.** Uma categoria some e as receitas
 *    dela iriam junto, pela chave estrangeira. Quem quer aposentar um termo
 *    usa `ativo: false`: o app para de oferecer o filtro e a receita fica.
 */
@Injectable()
export class TaxonomiaDaCozinhaService {
  constructor(private readonly prisma: PrismaService) {}

  /** O painel vê tudo, inclusive os termos aposentados. */
  listarCategorias() {
    return this.prisma.recipeCategory.findMany({
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
      select: { ...CAMPOS, _count: { select: { receitas: true } } },
    });
  }

  listarObjetivos() {
    return this.prisma.recipeObjective.findMany({
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
      select: { ...CAMPOS, _count: { select: { receitas: true } } },
    });
  }

  async criarCategoria(dados: TermoDaCozinhaDto) {
    const slug = this.conferirSlug(dados.nome);
    const jaExiste = await this.prisma.recipeCategory.findUnique({ where: { slug } });
    if (jaExiste) throw new ConflictException(`Já existe a categoria "${jaExiste.nome}"`);
    return this.prisma.recipeCategory.create({
      data: { id: `cat-${slug}`, ...this.limpar(dados), slug },
      select: CAMPOS,
    });
  }

  async criarObjetivo(dados: TermoDaCozinhaDto) {
    const slug = this.conferirSlug(dados.nome);
    const jaExiste = await this.prisma.recipeObjective.findUnique({ where: { slug } });
    if (jaExiste) throw new ConflictException(`Já existe o objetivo "${jaExiste.nome}"`);
    return this.prisma.recipeObjective.create({
      data: { id: `obj-${slug}`, ...this.limpar(dados), slug },
      select: CAMPOS,
    });
  }

  async editarCategoria(id: string, dados: EdicaoDeTermoDaCozinhaDto) {
    const atual = await this.prisma.recipeCategory.findUnique({ where: { id } });
    if (!atual) throw new NotFoundException('Categoria não encontrada');
    const mudanca = await this.mudancaDe(atual, dados, (slug) =>
      this.prisma.recipeCategory.findUnique({ where: { slug } }),
    );
    return this.prisma.recipeCategory.update({ where: { id }, data: mudanca, select: CAMPOS });
  }

  async editarObjetivo(id: string, dados: EdicaoDeTermoDaCozinhaDto) {
    const atual = await this.prisma.recipeObjective.findUnique({ where: { id } });
    if (!atual) throw new NotFoundException('Objetivo não encontrado');
    const mudanca = await this.mudancaDe(atual, dados, (slug) =>
      this.prisma.recipeObjective.findUnique({ where: { slug } }),
    );
    return this.prisma.recipeObjective.update({ where: { id }, data: mudanca, select: CAMPOS });
  }

  async apagarCategoria(id: string) {
    const atual = await this.prisma.recipeCategory.findUnique({
      where: { id },
      select: { nome: true, _count: { select: { receitas: true } } },
    });
    if (!atual) throw new NotFoundException('Categoria não encontrada');
    this.conferirUso(atual._count.receitas, 'categoria');
    await this.prisma.recipeCategory.delete({ where: { id } });
    return { apagado: true };
  }

  async apagarObjetivo(id: string) {
    const atual = await this.prisma.recipeObjective.findUnique({
      where: { id },
      select: { nome: true, _count: { select: { receitas: true } } },
    });
    if (!atual) throw new NotFoundException('Objetivo não encontrado');
    this.conferirUso(atual._count.receitas, 'objetivo');
    await this.prisma.recipeObjective.delete({ where: { id } });
    return { apagado: true };
  }

  /** Nome que vira slug vazio ("###") não serve de filtro. */
  private conferirSlug(nome: string) {
    const slug = paraSlug(nome);
    if (!slug) throw new ConflictException('O nome precisa ter letras ou números');
    return slug;
  }

  private limpar(dados: TermoDaCozinhaDto) {
    return {
      nome: dados.nome.trim(),
      icone: dados.icone?.trim() || null,
      ordem: dados.ordem ?? 0,
      ativo: dados.ativo ?? true,
    };
  }

  /**
   * Monta a edição. Renomear muda o slug junto — senão o filtro do app
   * continuaria com o nome antigo — e por isso a duplicidade é conferida de
   * novo.
   */
  private async mudancaDe(
    atual: { id: string; nome: string },
    dados: EdicaoDeTermoDaCozinhaDto,
    procurarPorSlug: (slug: string) => Promise<{ id: string; nome: string } | null>,
  ) {
    const mudanca: {
      nome?: string;
      slug?: string;
      icone?: string | null;
      ordem?: number;
      ativo?: boolean;
    } = {};
    if (dados.nome !== undefined && dados.nome.trim() !== atual.nome) {
      const slug = this.conferirSlug(dados.nome);
      const outro = await procurarPorSlug(slug);
      if (outro && outro.id !== atual.id) throw new ConflictException(`Já existe "${outro.nome}"`);
      mudanca.nome = dados.nome.trim();
      mudanca.slug = slug;
    }
    if (dados.icone !== undefined) mudanca.icone = dados.icone.trim() || null;
    if (dados.ordem !== undefined) mudanca.ordem = dados.ordem;
    if (dados.ativo !== undefined) mudanca.ativo = dados.ativo;
    return mudanca;
  }

  private conferirUso(receitas: number, termo: string) {
    if (receitas > 0) {
      throw new ConflictException(
        `${receitas} receita(s) usam esta ${termo}. Desative em vez de apagar.`,
      );
    }
  }
}
