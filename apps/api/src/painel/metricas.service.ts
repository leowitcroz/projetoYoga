import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Papel } from '../auth/papeis.guard.js';

/**
 * As oito métricas da seção 1 do plano (ADM-09).
 *
 * Duas regras atravessam o arquivo inteiro:
 *
 * 1. **Nada de dado de saúde, nada de aluno identificável** (PRIV-02). Só
 *    saem contagens. Nenhum `userId`, nenhum e-mail, nenhuma resposta de
 *    check-in — nem agregada, porque "quantos relataram dor" ainda é saúde.
 * 2. **Professor vê só o que vem dos próprios conteúdos.** O recorte é por
 *    `Content.autorId`, o mesmo padrão do resto do painel.
 *
 * O "agregada" do requisito é levado ao pé da letra: métrica **por conteúdo**
 * só sai quando há gente suficiente para ela não descrever uma pessoa. Um
 * professor com um aluno veria, em "conclusão por duração", exatamente o que
 * aquele aluno fez e quando.
 */

/** A janela que as métricas olham. */
const JANELA_EM_DIAS = 30;

/**
 * Quantos alunos distintos um conteúdo precisa ter para virar linha própria.
 *
 * Abaixo disto, "média" e "total" são sinônimos de "o que fulano fez".
 */
const PISO_DE_AGREGACAO = 5;

export interface Metricas {
  janelaDias: number;
  /**
   * O recorte tem gente bastante para a palavra "agregada" ser verdadeira?
   *
   * Falso, e tudo vem zerado. O piso por conteúdo não alcançava os totais:
   * um professor com um aluno lia "6 concluídas, todas de manhã, uma também
   * salvou receita" — o comportamento daquela pessoa, uma linha de cada vez,
   * embaixo de um cabeçalho que promete o contrário.
   */
  agregacaoSuficiente: boolean;
  taxaDeConclusao: { concluidas: number; iniciadas: number };
  trocaDeRecomendacao: { trocadas: number; recomendadas: number };
  conclusaoPorDuracao: { faixa: string; concluidas: number }[];
  retornoSemanal: { semana: string; alunos: number }[];
  avancoEmTrilhas: { trilhaId: string; titulo: string; alunosQueAvancaram: number }[];
  feedbackDeIntensidade: { leveDemais: number; naMedida: number; pesadaDemais: number };
  usoPorHorario: { faixa: 'manha' | 'tarde' | 'noite'; praticas: number }[];
  consumoCruzado: { praticou: number; tambemAprendeu: number; tambemCozinhou: number };
}

interface EventoAgregavel {
  userId: string;
  conteudoId: string;
  tipo: string;
  dia: string;
  /** A hora local de quem praticou. Nula no histórico anterior à coluna. */
  hora: number | null;
  intensidadePercebida: string | null;
}

function faixaDeDuracao(minutos: number): string {
  if (minutos < 20) return '0-20';
  if (minutos <= 30) return '20-30';
  if (minutos <= 45) return '30-45';
  return '45+';
}

function periodo(hora: number): 'manha' | 'tarde' | 'noite' {
  if (hora < 12) return 'manha';
  if (hora < 18) return 'tarde';
  return 'noite';
}

/** A semana ISO de uma data AAAA-MM-DD, em UTC e a partir do texto. */
function semanaDe(dia: string): string {
  const [ano, mes, data] = dia.split('-').map(Number);
  const d = new Date(Date.UTC(ano ?? 1970, (mes ?? 1) - 1, data ?? 1));
  const diaDaSemana = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - diaDaSemana + 3);
  const primeiraQuinta = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const semana = 1 + Math.round((d.getTime() - primeiraQuinta.getTime()) / (7 * 86_400_000));
  return `${d.getUTCFullYear()}-W${String(semana).padStart(2, '0')}`;
}

function diasAntes(quantos: number): string {
  return new Date(Date.now() - quantos * 86_400_000).toISOString().slice(0, 10);
}

/** O que o painel recebe quando o recorte não alcança o piso de agregação. */
const VAZIO: Metricas = {
  janelaDias: JANELA_EM_DIAS,
  agregacaoSuficiente: false,
  taxaDeConclusao: { concluidas: 0, iniciadas: 0 },
  trocaDeRecomendacao: { trocadas: 0, recomendadas: 0 },
  conclusaoPorDuracao: [],
  retornoSemanal: [],
  avancoEmTrilhas: [],
  feedbackDeIntensidade: { leveDemais: 0, naMedida: 0, pesadaDemais: 0 },
  usoPorHorario: [
    { faixa: 'manha', praticas: 0 },
    { faixa: 'tarde', praticas: 0 },
    { faixa: 'noite', praticas: 0 },
  ],
  consumoCruzado: { praticou: 0, tambemAprendeu: 0, tambemCozinhou: 0 },
};

@Injectable()
export class MetricasService {
  constructor(private readonly prisma: PrismaService) {}

  private podeVerTudo(papel: Papel): boolean {
    return papel === 'MASTER' || papel === 'ADMIN';
  }

  async resumo(usuarioId: string, papel: Papel): Promise<Metricas> {
    const praticas = await this.prisma.content.findMany({
      where: this.podeVerTudo(papel) ? {} : { autorId: usuarioId },
      select: { id: true, duracaoMin: true, trilhaId: true, ordemTrilha: true, titulo: true },
    });
    const meus = praticas.map((item) => item.id);

    const eventos: EventoAgregavel[] = await this.prisma.practiceEvent.findMany({
      where: { conteudoId: { in: meus }, dia: { gte: diasAntes(JANELA_EM_DIAS) } },
      select: {
        userId: true,
        conteudoId: true,
        tipo: true,
        dia: true,
        hora: true,
        intensidadePercebida: true,
      },
    });

    const concluidas = eventos.filter((item) => item.tipo === 'CONCLUIDA');

    // O piso vale para o recorte inteiro, e não só para a métrica por conteúdo:
    // com menos de cinco alunos distintos, **toda** linha descreve uma pessoa,
    // do total de conclusões à faixa de horário. O master e o admin ficam de
    // fora porque o recorte deles é a base inteira — suprimi-la seria deixar a
    // equipe sem como validar o produto no beta (Fase 7).
    const alunosNoRecorte = new Set(eventos.map((item) => item.userId));
    if (!this.podeVerTudo(papel) && alunosNoRecorte.size < PISO_DE_AGREGACAO) {
      return VAZIO;
    }

    return {
      janelaDias: JANELA_EM_DIAS,
      agregacaoSuficiente: true,
      taxaDeConclusao: {
        concluidas: concluidas.length,
        iniciadas: eventos.filter((item) => item.tipo === 'INICIADA').length,
      },
      trocaDeRecomendacao: {
        trocadas: eventos.filter((item) => item.tipo === 'TROCADA').length,
        // Recomendações feitas no período, sem recorte por autor: a
        // recomendação é do dia da pessoa, não de um conteúdo de ninguém.
        recomendadas: this.podeVerTudo(papel)
          ? await this.prisma.recommendation.count({
              where: { dia: { gte: diasAntes(JANELA_EM_DIAS) } },
            })
          : 0,
      },
      conclusaoPorDuracao: this.porDuracao(concluidas, praticas),
      retornoSemanal: this.porSemana(concluidas),
      avancoEmTrilhas: await this.porTrilha(concluidas, praticas),
      feedbackDeIntensidade: {
        leveDemais: concluidas.filter((i) => i.intensidadePercebida === 'leve-demais').length,
        naMedida: concluidas.filter((i) => i.intensidadePercebida === 'na-medida').length,
        pesadaDemais: concluidas.filter((i) => i.intensidadePercebida === 'pesada-demais').length,
      },
      usoPorHorario: this.porHorario(concluidas),
      consumoCruzado: await this.cruzado(concluidas),
    };
  }

  /** Conteúdo com alunos de menos não vira linha própria (PISO_DE_AGREGACAO). */
  private comAgregacaoSuficiente(eventos: EventoAgregavel[]): Set<string> {
    const alunosPorConteudo = new Map<string, Set<string>>();
    for (const evento of eventos) {
      const atual = alunosPorConteudo.get(evento.conteudoId) ?? new Set<string>();
      atual.add(evento.userId);
      alunosPorConteudo.set(evento.conteudoId, atual);
    }

    const bastante = new Set<string>();
    for (const [conteudoId, alunos] of alunosPorConteudo) {
      if (alunos.size >= PISO_DE_AGREGACAO) bastante.add(conteudoId);
    }
    return bastante;
  }

  private porDuracao(
    concluidas: EventoAgregavel[],
    praticas: { id: string; duracaoMin: number }[],
  ): { faixa: string; concluidas: number }[] {
    const permitidos = this.comAgregacaoSuficiente(concluidas);
    const duracao = new Map(praticas.map((item) => [item.id, item.duracaoMin]));
    const contagem = new Map<string, number>();

    for (const evento of concluidas) {
      if (!permitidos.has(evento.conteudoId)) continue;
      const minutos = duracao.get(evento.conteudoId);
      if (minutos === undefined) continue;
      const faixa = faixaDeDuracao(minutos);
      contagem.set(faixa, (contagem.get(faixa) ?? 0) + 1);
    }

    return [...contagem.entries()]
      .map(([faixa, total]) => ({ faixa, concluidas: total }))
      .sort((a, b) => a.faixa.localeCompare(b.faixa));
  }

  /** Alunos distintos por semana: continuidade é gente que volta, não sessão. */
  private porSemana(concluidas: EventoAgregavel[]): { semana: string; alunos: number }[] {
    const porSemana = new Map<string, Set<string>>();
    for (const evento of concluidas) {
      const semana = semanaDe(evento.dia);
      const atual = porSemana.get(semana) ?? new Set<string>();
      atual.add(evento.userId);
      porSemana.set(semana, atual);
    }

    return [...porSemana.entries()]
      .map(([semana, alunos]) => ({ semana, alunos: alunos.size }))
      .sort((a, b) => a.semana.localeCompare(b.semana));
  }

  private async porTrilha(
    concluidas: EventoAgregavel[],
    praticas: { id: string; trilhaId: string | null; ordemTrilha: number | null; titulo: string }[],
  ): Promise<{ trilhaId: string; titulo: string; alunosQueAvancaram: number }[]> {
    const porId = new Map(praticas.map((item) => [item.id, item]));
    // Avançar é ter passado da primeira aula: quem só fez a aula 1 começou,
    // não avançou.
    const avancos = new Map<string, Set<string>>();

    for (const evento of concluidas) {
      const pratica = porId.get(evento.conteudoId);
      if (!pratica?.trilhaId || (pratica.ordemTrilha ?? 0) <= 1) continue;
      const atual = avancos.get(pratica.trilhaId) ?? new Set<string>();
      atual.add(evento.userId);
      avancos.set(pratica.trilhaId, atual);
    }

    const passaram = [...avancos.entries()].filter(
      ([, alunos]) => alunos.size >= PISO_DE_AGREGACAO,
    );

    // O título é o nome da trilha, e não o id: o painel renderiza este campo, e
    // "TRILHA-001 — 7 passaram da primeira" não diz nada a quem lê.
    const nomes = new Map(
      (
        await this.prisma.track.findMany({
          where: { id: { in: passaram.map(([trilhaId]) => trilhaId) } },
          select: { id: true, nome: true },
        })
      ).map((trilha) => [trilha.id, trilha.nome]),
    );

    return passaram.map(([trilhaId, alunos]) => ({
      trilhaId,
      titulo: nomes.get(trilhaId) ?? trilhaId,
      alunosQueAvancaram: alunos.size,
    }));
  }

  private porHorario(
    concluidas: EventoAgregavel[],
  ): { faixa: 'manha' | 'tarde' | 'noite'; praticas: number }[] {
    const contagem = { manha: 0, tarde: 0, noite: 0 };
    // Só quem tem hora do aparelho é contado. `criadoEm` é o relógio do
    // processo: com ele, a mesma base dava resposta diferente conforme o `TZ`
    // do host, e uma API em UTC punha à noite o que um aluno em BRT fez às 17h.
    for (const evento of concluidas) {
      if (evento.hora === null) continue;
      contagem[periodo(evento.hora)] += 1;
    }

    return [
      { faixa: 'manha' as const, praticas: contagem.manha },
      { faixa: 'tarde' as const, praticas: contagem.tarde },
      { faixa: 'noite' as const, praticas: contagem.noite },
    ];
  }

  /**
   * Prática leva a Aprender e a Cozinha?
   *
   * Conta pessoas, nunca lista quem: o número de quem praticou e, dentre
   * essas, quantas também assistiram a uma aula ou salvaram uma receita.
   */
  private async cruzado(
    concluidas: EventoAgregavel[],
  ): Promise<{ praticou: number; tambemAprendeu: number; tambemCozinhou: number }> {
    const praticantes = [...new Set(concluidas.map((item) => item.userId))];
    if (praticantes.length === 0) {
      return { praticou: 0, tambemAprendeu: 0, tambemCozinhou: 0 };
    }

    const [aulas, receitas] = await Promise.all([
      this.prisma.lessonEvent.findMany({
        where: { userId: { in: praticantes } },
        select: { userId: true },
        distinct: ['userId'],
      }),
      this.prisma.savedRecipe.findMany({
        where: { userId: { in: praticantes } },
        select: { userId: true },
        distinct: ['userId'],
      }),
    ]);

    return {
      praticou: praticantes.length,
      tambemAprendeu: aulas.length,
      tambemCozinhou: receitas.length,
    };
  }
}
