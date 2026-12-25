import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Papel } from '../auth/papeis.guard.js';
import type { AulaDoCursoDto, CursoDto } from './dto/curso.dto.js';
import {
  comoFicha,
  patchDeAprovacao,
  patchDeDevolucao,
  patchDeEdicao,
  patchDeRevisao,
  statusVisivel,
} from './fluxo-de-aprovacao.js';
import { proximoId } from './proximo-id.js';

/** Quantas vezes insistir quando dois cadastros disputam o mesmo número. */
const TENTATIVAS_DE_ID = 5;

/** P2002 é o código do Prisma para chave única repetida. */
function ehIdRepetido(problema: unknown): boolean {
  return (problema as { code?: string })?.code === 'P2002';
}

/** O que a ficha devolve de cada aula. */
const CAMPOS_DA_AULA = {
  id: true,
  titulo: true,
  descricao: true,
  ordem: true,
  tipo: true,
  duracaoMin: true,
  videoProvedor: true,
  videoId: true,
  capaUrl: true,
  texto: true,
} as const;

/**
 * Cursos e aulas pelo lado de quem cataloga (F5.1b).
 *
 * Mesmo fluxo de aprovação das práticas, receitas e orientações — as decisões
 * dele moram em `fluxo-de-aprovacao.ts`. O que é próprio daqui: **a aula não
 * tem status**. Ela vive dentro do curso, como as práticas de uma trilha, e
 * por isso a ficha chega com a lista inteira e o serviço reconcilia.
 *
 * Nenhuma rota devolve dado de aluno (ADM-10, PRIV-02).
 */
@Injectable()
export class CursosService {
  constructor(private readonly prisma: PrismaService) {}

  private podeVerTudo(papel: Papel): boolean {
    return papel === 'MASTER' || papel === 'ADMIN';
  }

  async listar(usuarioId: string, papel: Papel, status?: string) {
    const linhas = await this.prisma.course.findMany({
      where: this.podeVerTudo(papel) ? {} : { autorId: usuarioId },
      orderBy: { atualizadoEm: 'desc' },
      select: {
        id: true,
        titulo: true,
        tema: true,
        nivel: true,
        status: true,
        statusDoPendente: true,
        comentarioRevisao: true,
        atualizadoEm: true,
        autor: { select: { nome: true } },
        _count: { select: { aulas: true } },
      },
    });

    return linhas
      .map(({ statusDoPendente, _count, ...linha }) => ({
        ...linha,
        aulas: _count.aulas,
        status: statusVisivel({ ...linha, statusDoPendente, rascunhoPendente: null }),
        temEdicaoPendente: statusDoPendente !== null,
      }))
      .filter((linha) => !status || linha.status === status);
  }

  /** O que está esperando o master (F3.9), já com o texto que ele vai aprovar. */
  async fila() {
    const linhas = await this.prisma.course.findMany({
      where: { OR: [{ status: 'EM_REVISAO' }, { statusDoPendente: 'EM_REVISAO' }] },
      orderBy: { atualizadoEm: 'asc' },
      select: {
        id: true,
        titulo: true,
        tema: true,
        atualizadoEm: true,
        rascunhoPendente: true,
        autor: { select: { nome: true } },
      },
    });

    return linhas.map(({ rascunhoPendente, ...linha }) => {
      const pendente = comoFicha(rascunhoPendente);
      return {
        ...linha,
        titulo: (pendente?.titulo as string) ?? linha.titulo,
        tema: (pendente?.tema as string) ?? linha.tema,
        temEdicaoPendente: pendente !== null,
      };
    });
  }

  async buscar(id: string, usuarioId: string, papel: Papel) {
    const curso = await this.linha(id);

    if (!this.podeVerTudo(papel) && curso.autorId !== usuarioId) {
      throw new ForbiddenException('Este curso é de outro professor');
    }

    const { rascunhoPendente, statusDoPendente, aulas, ...colunas } = curso;
    return {
      ...colunas,
      aulas,
      // A edição pendente por cima: quem abre a ficha precisa ver o que mandou.
      ...(comoFicha(rascunhoPendente) ?? {}),
      id: curso.id,
      status: statusVisivel(curso),
      temEdicaoPendente: statusDoPendente !== null,
    };
  }

  async criar(usuarioId: string, dados: CursoDto) {
    const { aulas, ...colunas } = this.paraColunas(dados);

    for (let tentativa = 0; tentativa < TENTATIVAS_DE_ID; tentativa++) {
      try {
        const id = await this.gerarId();
        return await this.prisma.$transaction(async (tx) => {
          const criado = await tx.course.create({
            data: { id, autorId: usuarioId, status: 'RASCUNHO', ...colunas },
            select: { id: true, titulo: true, status: true },
          });
          await this.reconciliarAulas(tx, id, aulas);
          return criado;
        });
      } catch (problema) {
        if (!ehIdRepetido(problema)) throw problema;
      }
    }

    throw new BadRequestException('Muita gente cadastrando ao mesmo tempo. Salve de novo');
  }

  async atualizar(id: string, usuarioId: string, papel: Papel, dados: CursoDto) {
    await this.buscar(id, usuarioId, papel);
    const atual = await this.linha(id);
    const { aulas, ...colunas } = this.paraColunas(dados);

    /*
     * Rascunho pode estar vazio; o que o master vai aprovar, não.
     *
     * O `enviarParaRevisao` barra o curso sem aula, mas a edição não passa por
     * ele: num curso aprovado ela vai direto para a fila como rascunho
     * pendente, e num curso em revisão vai direto para as colunas que o master
     * está lendo. Pelos dois caminhos, aprovar publicaria uma capa com título
     * que o aluno abre em nada — e "Aprenda hoje" chegaria a oferecê-la.
     */
    if (aulas.length === 0 && ['APROVADO', 'EM_REVISAO'].includes(statusVisivel(atual))) {
      throw new BadRequestException(
        'Um curso publicado ou em revisão precisa de pelo menos uma aula',
      );
    }
    const patch = patchDeEdicao(
      { ...atual, aulas: this.semOrdem(atual.aulas) },
      { ...colunas, aulas },
    );

    await this.prisma.$transaction(async (tx) => {
      const { aulas: aulasDoPatch, ...dadosDoPatch } = patch.dados;
      void aulasDoPatch;

      await tx.course.update({
        where: { id },
        data: {
          ...(dadosDoPatch as Prisma.CourseUpdateInput),
          ...(patch.nasColunas ? { rascunhoPendente: Prisma.DbNull } : {}),
        },
      });

      // As aulas são linhas de outra tabela, e não colunas: numa edição que
      // está esperando revisão elas viajam dentro do `rascunhoPendente`,
      // porque trocá-las agora mudaria o curso que o aluno está assistindo.
      if (patch.nasColunas) await this.reconciliarAulas(tx, id, aulas);
    });

    return { id, titulo: dados.titulo, status: statusVisivel({ ...atual, ...patch.dados }) };
  }

  async enviarParaRevisao(id: string, usuarioId: string, papel: Papel) {
    await this.buscar(id, usuarioId, papel);
    const curso = await this.linha(id);

    // Curso sem aula é uma capa com título: aprovar isso publicaria uma trilha
    // que abre vazia para o aluno.
    const aulasDaVersao = this.aulasDaFicha(curso);
    if (aulasDaVersao === 0) {
      throw new BadRequestException('Acrescente ao menos uma aula antes de mandar para revisão');
    }

    await this.prisma.course.update({
      where: { id },
      data: patchDeRevisao(curso, 'Este curso') as Prisma.CourseUpdateInput,
    });

    return { id, status: 'EM_REVISAO' as const };
  }

  /** Só o master aprova, e nunca o próprio curso (ADM-06). */
  async aprovar(id: string, usuarioId: string) {
    const curso = await this.linha(id);
    if (curso.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar o seu curso');
    }

    const { limparRascunho, aulas, ...patch } = patchDeAprovacao(curso);

    await this.prisma.$transaction(async (tx) => {
      await tx.course.update({
        where: { id },
        data: {
          ...(patch as Prisma.CourseUpdateInput),
          ...(limparRascunho ? { rascunhoPendente: Prisma.DbNull } : {}),
        },
      });

      // Aprovar a edição é publicá-la: as aulas que viajaram no rascunho
      // passam a valer agora.
      if (Array.isArray(aulas)) {
        await this.reconciliarAulas(tx, id, aulas as AulaDoCursoDto[]);
      }
    });

    return { id, status: 'APROVADO' as const };
  }

  async devolver(id: string, usuarioId: string, comentario: string) {
    const curso = await this.linha(id);
    if (curso.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar o seu curso');
    }

    await this.prisma.course.update({
      where: { id },
      data: patchDeDevolucao(curso, comentario) as Prisma.CourseUpdateInput,
    });

    return { id, status: 'DEVOLVIDO' as const, comentarioRevisao: comentario };
  }

  /**
   * Só a ordem (EDU-02).
   *
   * Existe separado do `PUT` da ficha porque arrastar aulas pela tela não
   * muda o conteúdo delas, e reenviar o texto inteiro de dez aulas para
   * inverter duas mandaria a edição para a fila do master à toa.
   */
  async definirOrdem(id: string, usuarioId: string, papel: Papel, ids: string[]) {
    await this.buscar(id, usuarioId, papel);

    const aulas = await this.prisma.lesson.findMany({
      where: { cursoId: id },
      select: { id: true },
    });
    const conhecidas = new Set(aulas.map((aula) => aula.id));

    if (ids.length !== conhecidas.size || ids.some((aula) => !conhecidas.has(aula))) {
      throw new BadRequestException('A ordem precisa listar exatamente as aulas deste curso');
    }

    await this.prisma.$transaction(
      ids.map((aulaId, posicao) =>
        this.prisma.lesson.update({ where: { id: aulaId }, data: { ordem: posicao + 1 } }),
      ),
    );

    return { id, aulas: ids.length };
  }

  /** A linha de verdade, sem a edição pendente por cima. */
  private async linha(id: string) {
    const curso = await this.prisma.course.findUnique({
      where: { id },
      include: { aulas: { orderBy: { ordem: 'asc' }, select: CAMPOS_DA_AULA } },
    });
    if (!curso) throw new NotFoundException('Curso não encontrado');
    return curso;
  }

  /** Quantas aulas a versão que vai ser revisada tem. */
  private aulasDaFicha(curso: Awaited<ReturnType<CursosService['linha']>>): number {
    const pendente = comoFicha(curso.rascunhoPendente);
    if (pendente && Array.isArray(pendente.aulas)) return pendente.aulas.length;
    return curso.aulas.length;
  }

  /**
   * Põe as aulas do curso iguais à lista que chegou.
   *
   * Cria as novas, atualiza as que vieram com id, apaga as que sumiram e
   * renumera de 1 em diante — a posição é derivada da ordem da lista, e não
   * um campo que o painel precise manter em dia.
   *
   * A aula apagada leva junto o progresso de quem a assistiu, por cascade. É
   * o mesmo que acontece hoje quando o curso é apagado, e é o preço de a aula
   * não ter vida própria.
   */
  private async reconciliarAulas(
    tx: Prisma.TransactionClient,
    cursoId: string,
    aulas: AulaDoCursoDto[],
  ) {
    const existentes = await tx.lesson.findMany({ where: { cursoId }, select: { id: true } });
    const mantidos = new Set(aulas.map((aula) => aula.id).filter(Boolean) as string[]);

    const removidas = existentes.filter((aula) => !mantidos.has(aula.id)).map((aula) => aula.id);
    if (removidas.length > 0) {
      await tx.lesson.deleteMany({ where: { id: { in: removidas } } });
    }

    for (const [posicao, aula] of aulas.entries()) {
      const colunas = {
        titulo: aula.titulo.trim(),
        descricao: aula.descricao?.trim() || null,
        ordem: posicao + 1,
        tipo: aula.tipo,
        duracaoMin: aula.duracaoMin,
        videoProvedor: aula.videoProvedor ?? null,
        videoId: aula.videoId?.trim() || null,
        capaUrl: aula.capaUrl?.trim() || null,
        texto: aula.texto?.trim() || null,
      };

      if (aula.id && existentes.some((linha) => linha.id === aula.id)) {
        await tx.lesson.update({ where: { id: aula.id }, data: colunas });
        continue;
      }

      await tx.lesson.create({
        data: { id: `${cursoId}-A${posicao + 1}-${Date.now().toString(36)}`, cursoId, ...colunas },
      });
    }
  }

  /**
   * As aulas gravadas no formato da ficha que chega.
   *
   * É o que permite ao `patchDeEdicao` comparar o que veio com o que está no
   * banco: sem isso, salvar sem mexer em nada pareceria edição, e um curso
   * publicado que ninguém tocou iria para a fila do master.
   */
  private semOrdem(aulas: { ordem: number }[]): unknown[] {
    return aulas.map(({ ordem, ...resto }) => {
      void ordem;
      return resto;
    });
  }

  /** Ids no formato do acervo: CUR-001, CUR-002... */
  private async gerarId(): Promise<string> {
    const existentes = await this.prisma.course.findMany({
      where: { id: { startsWith: 'CUR-' } },
      select: { id: true },
    });

    return proximoId(
      'CUR-',
      existentes.map((linha) => linha.id),
    );
  }

  private paraColunas(dados: CursoDto) {
    return {
      titulo: dados.titulo.trim(),
      descricao: dados.descricao?.trim() || null,
      tema: dados.tema,
      nivel: dados.nivel,
      capaUrl: dados.capaUrl?.trim() || null,
      professor: dados.professor?.trim() || null,
      aulas: dados.aulas,
    };
  }
}
