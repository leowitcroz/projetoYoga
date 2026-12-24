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

  /** Salva o que mudou como versão nova, e a torna vigente. */
  async salvar(usuarioId: string, mudancas: PesosDoMotorDto) {
    const atual = await this.vigente();
    const config = lerConfig(mudancas, atual.config);

    this.conferirSomas(config);

    return this.gravar(usuarioId, config, atual.versao);
  }

  /** Volta a uma versão anterior criando uma nova com o conteúdo dela (ADM-08). */
  async reverter(usuarioId: string, versao: string) {
    const antiga = await this.prisma.engineConfigVersion.findUnique({ where: { versao } });
    if (!antiga) throw new NotFoundException(`Não existe uma versão ${versao} do motor`);

    return this.gravar(usuarioId, lerConfig(antiga.config), antiga.versao);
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

  private async gravar(usuarioId: string, config: EngineConfig, baseadaEm: string) {
    const versao = await this.proximaVersao();

    // O `versao` dentro do Json é o que o motor copia para a auditoria da
    // recomendação. Deixar o da versão anterior ali faria toda recomendação
    // apontar para a configuração errada.
    const guardada = { ...config, versao };

    return this.prisma.$transaction(async (tx) => {
      // Nesta ordem por causa do índice único parcial: duas vigentes ao mesmo
      // tempo seriam recusadas pelo banco.
      await tx.engineConfigVersion.updateMany({
        where: { vigente: true },
        data: { vigente: false },
      });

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
