import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { concluiuPeloTempo, limparTempo, ondeRetomar } from './regra-de-conclusao.js';

/**
 * Qual mídia o progresso está medindo.
 *
 * Um tipo de união em vez de dois parâmetros opcionais: assim não existe
 * chamada sem alvo nenhum nem com os dois — a mesma regra que o CHECK da
 * migration impõe no banco, só que pego na compilação.
 */
export type AlvoDoVideo = { aulaId: string } | { conteudoId: string };

export interface ProgressoDoAluno {
  /** Onde o player deve recomeçar, já com o recuo. */
  retomarEm: number;
  /** O que foi gravado, sem recuo: é o que desenha a barrinha nos cards. */
  segundosVistos: number;
  duracaoSeg: number;
}

const VAZIO: ProgressoDoAluno = { retomarEm: 0, segundosVistos: 0, duracaoSeg: 0 };

/**
 * Onde cada pessoa parou em cada vídeo (EDU-07).
 *
 * Serve o Aprender e o Praticar, porque a conta é a mesma nos dois: o que
 * muda é só a coluna de alvo e o que acontece ao chegar ao fim.
 */
@Injectable()
export class ProgressoDeVideoService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Grava onde a pessoa está e diz se isso concluiu o vídeo.
   *
   * Não cria o evento de conclusão: quem decide o que "concluir" significa é
   * quem chamou. No Aprender é um `LessonEvent`; no Praticar seria um
   * `PracticeEvent`, que alimenta o motor e por isso pertence ao F4.13.
   */
  async registrar(
    usuarioId: string,
    alvo: AlvoDoVideo,
    segundos: number,
    duracao: number,
  ): Promise<ProgressoDoAluno & { chegouAoFim: boolean }> {
    const duracaoSeg = Number.isFinite(duracao) && duracao > 0 ? Math.floor(duracao) : 0;
    const segundosVistos = limparTempo(segundos, duracaoSeg);

    const onde = this.ondeFica(usuarioId, alvo);
    const dados = { segundosVistos, duracaoSeg, ultimoAcessoEm: new Date() };

    await this.prisma.videoProgress.upsert({
      where: onde,
      create: { userId: usuarioId, ...alvo, ...dados },
      update: dados,
    });

    return {
      segundosVistos,
      duracaoSeg,
      retomarEm: ondeRetomar(segundosVistos, duracaoSeg),
      chegouAoFim: concluiuPeloTempo(segundosVistos, duracaoSeg),
    };
  }

  /** O progresso de um vídeo só. Nunca assistido devolve zeros, não nulo. */
  async de(usuarioId: string, alvo: AlvoDoVideo): Promise<ProgressoDoAluno> {
    const linha = await this.prisma.videoProgress.findUnique({
      where: this.ondeFica(usuarioId, alvo),
      select: { segundosVistos: true, duracaoSeg: true },
    });
    if (!linha) return VAZIO;

    return { ...linha, retomarEm: ondeRetomar(linha.segundosVistos, linha.duracaoSeg) };
  }

  /**
   * O progresso de uma lista inteira, numa consulta só.
   *
   * As listas do Aprender e do Praticar mostram a barrinha em cada card. Uma
   * consulta por card transformaria uma tela de vinte aulas em vinte idas ao
   * banco.
   */
  async deVarias(
    usuarioId: string,
    tipo: 'aula' | 'conteudo',
    ids: string[],
  ): Promise<Map<string, ProgressoDoAluno>> {
    const mapa = new Map<string, ProgressoDoAluno>();
    if (ids.length === 0) return mapa;

    const linhas = await this.prisma.videoProgress.findMany({
      where: {
        userId: usuarioId,
        ...(tipo === 'aula' ? { aulaId: { in: ids } } : { conteudoId: { in: ids } }),
      },
      select: { aulaId: true, conteudoId: true, segundosVistos: true, duracaoSeg: true },
    });

    for (const linha of linhas) {
      const chave = tipo === 'aula' ? linha.aulaId : linha.conteudoId;
      if (!chave) continue;
      mapa.set(chave, {
        segundosVistos: linha.segundosVistos,
        duracaoSeg: linha.duracaoSeg,
        retomarEm: ondeRetomar(linha.segundosVistos, linha.duracaoSeg),
      });
    }
    return mapa;
  }

  /**
   * Aulas começadas e ainda não concluídas, da mais recente para a mais
   * antiga.
   *
   * Note que isto **não** é o "Continue estudando" (EDU-03), que mostra a
   * próxima aula de um curso em andamento — aquela a pessoa talvez nem tenha
   * aberto ainda. Aqui é só o que ficou pela metade.
   *
   * O filtro de concluída é pelo `LessonEvent`, e não por uma coluna daqui:
   * quem marca na mão sem assistir também sai da lista, que é o que a pessoa
   * espera depois de marcar.
   */
  async continuarAssistindo(usuarioId: string, quantas = 10) {
    const linhas = await this.prisma.videoProgress.findMany({
      where: {
        userId: usuarioId,
        aulaId: { not: null },
        segundosVistos: { gt: 0 },
        aula: {
          curso: { status: 'APROVADO' },
          eventos: { none: { userId: usuarioId } },
        },
      },
      orderBy: { ultimoAcessoEm: 'desc' },
      take: quantas,
      select: {
        segundosVistos: true,
        duracaoSeg: true,
        ultimoAcessoEm: true,
        aula: {
          select: {
            id: true,
            titulo: true,
            ordem: true,
            duracaoMin: true,
            capaUrl: true,
            curso: { select: { id: true, titulo: true, tema: true, capaUrl: true } },
          },
        },
      },
    });

    return linhas.flatMap((linha) => {
      if (!linha.aula) return [];
      return [
        {
          ...linha.aula,
          ultimoAcessoEm: linha.ultimoAcessoEm,
          progresso: {
            segundosVistos: linha.segundosVistos,
            duracaoSeg: linha.duracaoSeg,
            retomarEm: ondeRetomar(linha.segundosVistos, linha.duracaoSeg),
          },
        },
      ];
    });
  }

  /**
   * A chave única da linha.
   *
   * São duas únicas diferentes no banco — `(userId, aulaId)` e
   * `(userId, conteudoId)` — e o Prisma gera um nome para cada uma.
   */
  private ondeFica(usuarioId: string, alvo: AlvoDoVideo) {
    return 'aulaId' in alvo
      ? { userId_aulaId: { userId: usuarioId, aulaId: alvo.aulaId } }
      : { userId_conteudoId: { userId: usuarioId, conteudoId: alvo.conteudoId } };
  }
}
