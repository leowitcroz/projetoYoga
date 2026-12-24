import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Papel } from '../auth/papeis.guard.js';
import type { ConteudoDto } from './dto/conteudo.dto.js';
import { lerVideo } from './video.js';

/** Quantas vezes insistir quando dois cadastros disputam o mesmo número. */
const TENTATIVAS_DE_ID = 5;

/** P2002 é o código do Prisma para chave única repetida. */
function ehIdRepetido(problema: unknown): boolean {
  return (problema as { code?: string })?.code === 'P2002';
}

/**
 * Catálogo pelo lado de quem cataloga (ADM-02, ADM-03, ADM-06).
 *
 * Duas regras atravessam tudo aqui:
 *  - o professor mexe no que é dele; o master e o admin veem tudo;
 *  - só o master aprova, e ninguém aprova o próprio conteúdo.
 */
@Injectable()
export class PainelService {
  constructor(private readonly prisma: PrismaService) {}

  private podeVerTudo(papel: Papel): boolean {
    return papel === 'MASTER' || papel === 'ADMIN';
  }

  async listar(usuarioId: string, papel: Papel, status?: string) {
    const linhas = await this.prisma.content.findMany({
      where: this.podeVerTudo(papel) ? {} : { autorId: usuarioId },
      orderBy: { atualizadoEm: 'desc' },
      select: {
        id: true,
        titulo: true,
        modalidade: true,
        duracaoMin: true,
        nivelTecnico: true,
        status: true,
        statusDoPendente: true,
        comentarioRevisao: true,
        atualizadoEm: true,
        autor: { select: { nome: true } },
        trilha: { select: { id: true, nome: true } },
        ordemTrilha: true,
      },
    });

    // O filtro por status é aplicado depois da consulta porque o status que o
    // painel mostra é o da edição pendente quando existe uma (F3.10), e não o
    // da versão publicada. Filtrar no banco listaria como "aprovada" a prática
    // cuja correção está esperando o master.
    return linhas
      .map(({ statusDoPendente, ...linha }) => ({
        ...linha,
        status: statusDoPendente ?? linha.status,
        /// `true` quando há uma edição esperando revisão por cima do que está no ar.
        temEdicaoPendente: statusDoPendente !== null,
      }))
      .filter((linha) => !status || linha.status === status);
  }

  /** Fila do master: o que está esperando revisão (F3.9). */
  async fila() {
    const linhas = await this.prisma.content.findMany({
      where: { OR: [{ status: 'EM_REVISAO' }, { statusDoPendente: 'EM_REVISAO' }] },
      orderBy: { atualizadoEm: 'asc' },
      select: {
        id: true,
        titulo: true,
        modalidade: true,
        duracaoMin: true,
        atualizadoEm: true,
        rascunhoPendente: true,
        autor: { select: { nome: true } },
      },
    });

    // O master precisa ver o título que vai aprovar, não o que está no ar.
    // Só estes três campos: o rascunho tem a ficha inteira, e despejá-la aqui
    // engordaria a fila com dados que a tela não usa.
    return linhas.map(({ rascunhoPendente, ...linha }) => {
      const pendente = this.comoFicha(rascunhoPendente);
      if (!pendente) return { ...linha, temEdicaoPendente: false };

      return {
        ...linha,
        titulo: (pendente.titulo as string) ?? linha.titulo,
        modalidade: (pendente.modalidade as string) ?? linha.modalidade,
        duracaoMin: (pendente.duracaoMin as number) ?? linha.duracaoMin,
        temEdicaoPendente: true,
      };
    });
  }

  async buscar(id: string, usuarioId: string, papel: Papel) {
    const conteudo = await this.prisma.content.findUnique({ where: { id } });
    if (!conteudo) throw new NotFoundException('Prática não encontrada');

    if (!this.podeVerTudo(papel) && conteudo.autorId !== usuarioId) {
      throw new ForbiddenException('Esta prática é de outro professor');
    }

    // Quem abre a ficha no painel vê a edição pendente, não o texto no ar:
    // senão o professor reabre o que acabou de mandar e acha que perdeu o
    // trabalho. Quem lê pelo app continua lendo as colunas.
    const { rascunhoPendente, statusDoPendente, ...colunas } = conteudo;
    return {
      ...colunas,
      ...(this.comoFicha(rascunhoPendente) ?? {}),
      id: conteudo.id,
      status: statusDoPendente ?? conteudo.status,
      temEdicaoPendente: statusDoPendente !== null,
    };
  }

  /**
   * O `rascunhoPendente` é `Json?`, então o Prisma o entrega como
   * `JsonValue | null`: pode ser número, texto ou lista. Só interessa quando é
   * um objeto, que é como o `atualizar` grava.
   */
  private comoFicha(valor: unknown): Record<string, unknown> | null {
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
    return valor as Record<string, unknown>;
  }

  /** A linha de verdade, sem a edição pendente por cima. Para uso interno. */
  private async linha(id: string) {
    const conteudo = await this.prisma.content.findUnique({ where: { id } });
    if (!conteudo) throw new NotFoundException('Prática não encontrada');
    return conteudo;
  }

  async criar(usuarioId: string, dados: ConteudoDto) {
    const trilha = await this.lugarNaTrilha(dados.trilhaId, null, null);
    const colunas = this.paraColunas(dados);

    // O id vem de "o último PRAT- mais um", então dois professores clicando
    // em "Nova prática" no mesmo instante escolhem o mesmo número e um deles
    // esbarra na chave duplicada. Em vez de devolver erro a quem não fez nada
    // de errado, pegamos o próximo livre e tentamos de novo.
    for (let tentativa = 0; tentativa < TENTATIVAS_DE_ID; tentativa++) {
      try {
        return await this.prisma.content.create({
          data: {
            id: await this.gerarId(),
            autorId: usuarioId,
            status: 'RASCUNHO',
            tipo: 'pratica',
            ...colunas,
            ...trilha,
          },
          select: { id: true, titulo: true, status: true },
        });
      } catch (problema) {
        if (!ehIdRepetido(problema)) throw problema;
      }
    }

    throw new ConflictException('Muita gente cadastrando ao mesmo tempo. Salve de novo');
  }

  async atualizar(id: string, usuarioId: string, papel: Papel, dados: ConteudoDto) {
    await this.buscar(id, usuarioId, papel);
    const atual = await this.linha(id);
    const trilha = await this.lugarNaTrilha(dados.trilhaId, atual.trilhaId, atual.ordemTrilha);
    const ficha = { ...this.paraColunas(dados), ...trilha };

    // ADM-06 e F3.10: mexer num conteúdo publicado exige nova revisão, e a
    // versão que já está no ar continua valendo até o master aprovar a
    // mudança. Como o app lê as colunas e só enxerga o que está APROVADO,
    // gravar a ficha editada por cima tirava a prática do ar na hora e ainda
    // apagava o texto aprovado. A edição espera no `rascunhoPendente`.
    if (atual.status === 'APROVADO') {
      const atualizada = await this.prisma.content.update({
        where: { id },
        data: { rascunhoPendente: ficha, statusDoPendente: 'EM_REVISAO', comentarioRevisao: null },
        select: { id: true, status: true },
      });
      return { id: atualizada.id, titulo: ficha.titulo, status: 'EM_REVISAO' as const };
    }

    return this.prisma.content.update({
      where: { id },
      // `DbNull` e não `null`: num campo Json o Prisma exige dizer qual nulo
      // se quer, e `null` sozinho nem compila.
      data: { ...ficha, rascunhoPendente: Prisma.DbNull, statusDoPendente: null },
      select: { id: true, titulo: true, status: true },
    });
  }

  async enviarParaRevisao(id: string, usuarioId: string, papel: Papel) {
    await this.buscar(id, usuarioId, papel);
    const conteudo = await this.linha(id);

    const emRevisao = conteudo.statusDoPendente ?? conteudo.status;
    if (emRevisao === 'EM_REVISAO') {
      throw new BadRequestException('Esta prática já está na fila de revisão');
    }

    // Quando existe uma edição pendente, é ela que vai para a fila. Mexer no
    // `status` aqui despublicaria a versão que está no ar (F3.10).
    if (conteudo.statusDoPendente !== null) {
      await this.prisma.content.update({
        where: { id },
        data: { statusDoPendente: 'EM_REVISAO', comentarioRevisao: null },
      });
      return { id, status: 'EM_REVISAO' as const };
    }

    return this.prisma.content.update({
      where: { id },
      data: { status: 'EM_REVISAO', comentarioRevisao: null },
      select: { id: true, status: true },
    });
  }

  /** Só o master aprova, e nunca o próprio conteúdo (ADM-06). */
  async aprovar(id: string, usuarioId: string) {
    const conteudo = await this.prisma.content.findUnique({ where: { id } });
    if (!conteudo) throw new NotFoundException('Prática não encontrada');

    if (conteudo.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar a sua prática');
    }

    // F3.10: aprovar uma edição pendente é publicá-la — a ficha que esperava
    // passa para as colunas, que são o que o app lê, e o pendente some.
    if (conteudo.statusDoPendente !== null) {
      if (conteudo.statusDoPendente !== 'EM_REVISAO') {
        throw new BadRequestException('Só é possível aprovar o que está em revisão');
      }

      const ficha = this.comoFicha(conteudo.rascunhoPendente) ?? {};
      return this.prisma.content.update({
        where: { id },
        data: {
          ...(ficha as Prisma.ContentUpdateInput),
          status: 'APROVADO',
          rascunhoPendente: Prisma.DbNull,
          statusDoPendente: null,
          comentarioRevisao: null,
        },
        select: { id: true, status: true },
      });
    }

    if (conteudo.status !== 'EM_REVISAO') {
      throw new BadRequestException('Só é possível aprovar o que está em revisão');
    }

    return this.prisma.content.update({
      where: { id },
      data: { status: 'APROVADO', comentarioRevisao: null },
      select: { id: true, status: true },
    });
  }

  async devolver(id: string, usuarioId: string, comentario: string) {
    const conteudo = await this.prisma.content.findUnique({ where: { id } });
    if (!conteudo) throw new NotFoundException('Prática não encontrada');

    if (conteudo.autorId === usuarioId) {
      throw new ForbiddenException('Peça a outro professor master para revisar a sua prática');
    }

    // F3.10: o master recusou a edição, não a prática. Quem já estava
    // assistindo não pode perder a aula porque o título novo ficou ruim — o
    // `status` da versão publicada não se mexe, só o da edição.
    if (conteudo.statusDoPendente !== null) {
      await this.prisma.content.update({
        where: { id },
        data: { statusDoPendente: 'DEVOLVIDO', comentarioRevisao: comentario },
      });
      return { id, status: 'DEVOLVIDO' as const, comentarioRevisao: comentario };
    }

    return this.prisma.content.update({
      where: { id },
      data: { status: 'DEVOLVIDO', comentarioRevisao: comentario },
      select: { id: true, status: true, comentarioRevisao: true },
    });
  }

  /** Ids no formato do catálogo: PRAT-001, PRAT-002... */
  private async gerarId(): Promise<string> {
    const ultimo = await this.prisma.content.findFirst({
      where: { id: { startsWith: 'PRAT-' } },
      orderBy: { id: 'desc' },
      select: { id: true },
    });

    const numero = ultimo ? Number(ultimo.id.replace('PRAT-', '')) + 1 : 1;
    return `PRAT-${String(numero).padStart(3, '0')}`;
  }

  private paraColunas(dados: ConteudoDto) {
    // O link do YouTube vira provedor + identificador. Link que não dá para
    // ler é recusado na hora, em vez de virar uma prática sem vídeo.
    const video = dados.videoUrl ? lerVideo(dados.videoUrl) : null;
    if (dados.videoUrl && !video) {
      throw new BadRequestException(
        'Não reconheci esse link do YouTube. Cole o endereço do vídeo, como https://youtu.be/xxxxxxxxxxx',
      );
    }

    return {
      titulo: dados.titulo.trim(),
      modalidade: dados.modalidade,
      area: dados.area,
      duracaoMin: dados.duracaoMin,
      nivelTecnico: dados.nivelTecnico,
      demandaFisica: dados.demandaFisica,
      professor: dados.professor?.trim() ?? null,
      capaUrl: dados.capaUrl?.trim() ?? null,
      videoProvedor: video?.provedor ?? null,
      videoId: video?.id ?? null,
      objetivos: this.somenteNumeros(dados.objetivos, 5),
      caracteristicas: { ...dados.caracteristicas } as Record<string, number>,
      // Sem chaves com `undefined`: o Prisma só aceita JSON de verdade.
      seguranca: JSON.parse(JSON.stringify(dados.seguranca)) as Record<string, number | boolean>,
      ayurveda: dados.ayurveda ? this.somenteNumeros(dados.ayurveda, 3) : undefined,
      estrutura: this.conferirEstrutura(dados),
    };
  }

  /**
   * Os blocos da prática têm de somar a duração (PRA-07).
   *
   * A tela do aluno mostra "Āsanas — 14 min" antes de ele começar. Se os
   * blocos somarem 25 numa prática de 28, a tela passa a mentir sobre a
   * própria aula, e é o tipo de erro que ninguém percebe olhando a ficha.
   */
  private conferirEstrutura(dados: ConteudoDto) {
    const blocos = dados.estrutura ?? [];
    if (blocos.length === 0) return undefined;

    const soma = blocos.reduce((total, bloco) => total + bloco.minutos, 0);
    if (soma !== dados.duracaoMin) {
      throw new BadRequestException(
        `Os blocos somam ${soma} min e a prática dura ${dados.duracaoMin} min. ` +
          'Ajuste os blocos ou a duração para os dois baterem.',
      );
    }

    const repetido = blocos.find(
      (bloco, indice) => blocos.findIndex((item) => item.tipo === bloco.tipo) !== indice,
    );
    if (repetido) {
      throw new BadRequestException(
        'Cada bloco aparece uma vez só. Some os minutos num bloco único',
      );
    }

    return blocos.map((bloco) => ({ tipo: bloco.tipo, minutos: bloco.minutos }));
  }

  /**
   * Onde a prática entra na trilha (ADM-05).
   *
   * A posição não é digitada: quem muda de trilha vai para o fim da fila, e
   * quem continua na mesma fica onde estava — salvar a ficha para corrigir o
   * título não pode reembaralhar a sequência que o professor montou.
   */
  private async lugarNaTrilha(
    escolhida: string | undefined,
    trilhaAtual: string | null,
    ordemAtual: number | null,
  ): Promise<{ trilhaId: string | null; ordemTrilha: number | null }> {
    const trilhaId = escolhida?.trim() || null;

    if (!trilhaId) return { trilhaId: null, ordemTrilha: null };
    if (trilhaId === trilhaAtual) return { trilhaId, ordemTrilha: ordemAtual };

    const trilha = await this.prisma.track.findUnique({
      where: { id: trilhaId },
      select: { id: true },
    });
    if (!trilha) throw new BadRequestException('Essa trilha não existe mais');

    const ultima = await this.prisma.content.findFirst({
      where: { trilhaId },
      orderBy: { ordemTrilha: 'desc' },
      select: { ordemTrilha: true },
    });

    return { trilhaId, ordemTrilha: (ultima?.ordemTrilha ?? 0) + 1 };
  }

  /** Descarta o que não é número e o que está fora da escala. */
  private somenteNumeros(valores: Record<string, number>, maximo: number): Record<string, number> {
    const limpo: Record<string, number> = {};
    for (const [chave, valor] of Object.entries(valores)) {
      if (typeof valor === 'number' && valor > 0 && valor <= maximo)
        limpo[chave] = Math.round(valor);
    }
    return limpo;
  }
}
