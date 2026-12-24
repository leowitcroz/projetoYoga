import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CONFIG_V1, lerConfig, type EngineConfig } from '@life/motor';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PesosDoMotorDto } from './dto/pesos.dto.js';

/** Os dois grupos que precisam somar 100, com o nome que aparece no erro. */
const SOMAS = [
  { nome: 'Os pesos do ranking', ler: (config: EngineConfig) => config.pesos },
  { nome: 'Os pesos da cozinha', ler: (config: EngineConfig) => config.cozinha.pesos },
];

function somar(pesos: Record<string, number>): number {
  return Object.values(pesos).reduce((total, peso) => total + peso, 0);
}

/**
 * Os parâmetros do motor pelo painel (ADM-08).
 *
 * Toda alteração grava uma linha nova; nenhuma reescreve a anterior. É o que
 * permite voltar atrás e o que faz a recomendação registrar com que
 * configuração foi tomada.
 */
/** Quantas vezes refazer a gravação quando outra pessoa salvou no meio. */
const TENTATIVAS = 5;

function ehChaveRepetida(problema: unknown): boolean {
  return (problema as { code?: string })?.code === 'P2002';
}

/**
 * Levantada quando a vigente mudou entre a leitura e a gravação. Não sai da
 * classe: quem a vê é o laço de nova tentativa, que relê e mescla de novo.
 */
class VigenteMudou extends Error {}

function ehConflito(problema: unknown): boolean {
  return problema instanceof VigenteMudou || ehChaveRepetida(problema);
}

@Injectable()
export class MotorService {
  constructor(private readonly prisma: PrismaService) {}

  async vigente() {
    const linha = await this.prisma.engineConfigVersion.findFirst({
      where: { vigente: true },
      include: { autor: { select: { nome: true } } },
    });

    // Banco sem seed: devolve a v1 compilada, para o editor ter de onde partir.
    if (!linha) return { versao: CONFIG_V1.versao, config: CONFIG_V1, vigente: true, autor: null };

    return linha;
  }

  /** O histórico, da mais nova para a mais velha. Sem o Json inteiro. */
  versoes() {
    return this.prisma.engineConfigVersion.findMany({
      orderBy: { criadoEm: 'desc' },
      take: 100,
      select: {
        versao: true,
        baseadaEm: true,
        vigente: true,
        criadoEm: true,
        autor: { select: { nome: true } },
      },
    });
  }

  /**
   * Salva o que mudou como versão nova, e a torna vigente.
   *
   * A leitura da base entra no laço de propósito: dois admins salvando ao
   * mesmo tempo leem a mesma vigente, calculam o mesmo número de versão e o
   * segundo bate no índice único. Repetindo a leitura, ele passa a mesclar
   * sobre a versão que o primeiro acabou de gravar, em vez de apagá-la.
   */
  async salvar(usuarioId: string, mudancas: PesosDoMotorDto) {
    for (let tentativa = 0; tentativa < TENTATIVAS; tentativa += 1) {
      const atual = await this.vigente();
      const config = lerConfig(mudancas, atual.config);

      this.conferirSomas(config);
      this.conferirTempo(config);

      try {
        return await this.gravar(usuarioId, config, atual.versao, true);
      } catch (problema) {
        if (!ehConflito(problema)) throw problema;
      }
    }

    throw new BadRequestException('Outra pessoa salvou ao mesmo tempo. Salve de novo');
  }

  /** Volta a uma versão anterior criando uma nova com o conteúdo dela (ADM-08). */
  async reverter(usuarioId: string, versao: string) {
    const antiga = await this.prisma.engineConfigVersion.findUnique({ where: { versao } });
    if (!antiga) throw new NotFoundException(`Não existe uma versão ${versao} do motor`);

    for (let tentativa = 0; tentativa < TENTATIVAS; tentativa += 1) {
      try {
        return await this.gravar(usuarioId, lerConfig(antiga.config), antiga.versao);
      } catch (problema) {
        if (!ehConflito(problema)) throw problema;
      }
    }

    throw new BadRequestException('Outra pessoa salvou ao mesmo tempo. Salve de novo');
  }

  private conferirSomas(config: EngineConfig) {
    for (const grupo of SOMAS) {
      const soma = somar(grupo.ler(config) as unknown as Record<string, number>);
      if (soma !== 100) {
        throw new BadRequestException(
          `${grupo.nome} precisam somar 100, e somam ${soma}. Ajuste antes de salvar.`,
        );
      }
    }
  }

  /**
   * O MOT-03 reescrito em 29/09: o tempo pesa no ranking mas não vence a
   * adequação. A penalidade por prática mais curta precisa ficar abaixo do
   * peso do estado do dia, senão quem está cansado e escolheu 60 minutos passa
   * a receber a prática longa em vez da suave — com as duas somas em 100 e
   * nada na tela dizendo o que mudou.
   */
  private conferirTempo(config: EngineConfig) {
    if (config.tempo.penalidadeMaxima >= config.pesos.estado) {
      throw new BadRequestException(
        `A penalidade por tempo (${config.tempo.penalidadeMaxima}) precisa ficar abaixo do peso ` +
          `do estado do dia (${config.pesos.estado}): a prática certa para hoje tem de ganhar ` +
          `da do tamanho certo que não serve.`,
      );
    }
  }

  /**
   * `sobreAVigente` liga a guarda otimista: a transação só vale se a versão
   * que a mescla usou como base continuar sendo a vigente. Sem ela, duas
   * gravações simultâneas podem não colidir no índice — a segunda desliga a
   * primeira e grava sem a edição dela, e ninguém é avisado.
   */
  private async gravar(
    usuarioId: string,
    config: EngineConfig,
    baseadaEm: string,
    sobreAVigente = false,
  ) {
    const versao = await this.proximaVersao();

    // O `versao` dentro do Json é o que o motor copia para a auditoria da
    // recomendação. Deixar o da versão anterior ali faria toda recomendação
    // apontar para a configuração errada.
    const guardada = { ...config, versao };

    return this.prisma.$transaction(async (tx) => {
      // Nesta ordem por causa do índice único parcial: duas vigentes ao mesmo
      // tempo seriam recusadas pelo banco.
      const desligadas = await tx.engineConfigVersion.updateMany({
        where: { vigente: true, ...(sobreAVigente ? { versao: baseadaEm } : {}) },
        data: { vigente: false },
      });

      // Zero com `sobreAVigente` só acontece quando outra pessoa trocou a
      // vigente no meio do caminho — ou quando o banco ainda não tem nenhuma,
      // e aí não há edição alheia para perder.
      if (sobreAVigente && desligadas.count === 0) {
        const existe = await tx.engineConfigVersion.count({ where: { vigente: true } });
        if (existe > 0) throw new VigenteMudou();
      }

      return tx.engineConfigVersion.create({
        data: {
          versao,
          config: guardada as unknown as Prisma.InputJsonValue,
          autorId: usuarioId,
          baseadaEm,
          vigente: true,
        },
        select: { versao: true, baseadaEm: true, vigente: true, criadoEm: true },
      });
    });
  }

  /** `v1` → `v2` → `v3`. Ignora o que não seja `v` seguido de número. */
  private async proximaVersao(): Promise<string> {
    const linhas = await this.prisma.engineConfigVersion.findMany({ select: { versao: true } });

    const maior = linhas.reduce((maximo, linha) => {
      const achado = /^v(\d+)$/.exec(linha.versao);
      return achado ? Math.max(maximo, Number(achado[1])) : maximo;
    }, 0);

    return `v${maior + 1}`;
  }
}
