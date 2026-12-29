// Script solto: diferente da API, aqui ninguém carrega o .env por nós.
import 'dotenv/config';
import { CATALOGO_DE_TESTE } from '@life/motor';
import { CATALOGO_DE_DEV, NOMES_DAS_TRILHAS_DE_DEV } from './catalogo-de-dev.js';
import { PrismaService } from './prisma/prisma.service.js';
import { paraLinha } from './hoje/tradutor.js';
import { semearCursos } from './aprender/semear-cursos.js';
import { videoDeTeste } from './video/videos-de-teste.js';
import { semearCozinha } from './cozinha/semear-cozinha.js';
import { semearAyurveda } from './ayurveda/semear-ayurveda.js';
import { semearConfigDoMotor } from './comum/semear-config-do-motor.js';

/**
 * Popula o banco com o catálogo de teste da Fase 1 (F2.2).
 *
 * São práticas fictícias. O catálogo de verdade é cadastrado pelos professores
 * no painel (Fase 3), então em produção este script não roda por conta
 * própria: é preciso ligar `SEED_CATALOGO_DE_TESTE=1`, de propósito, para o
 * ambiente de demonstração ter o que mostrar.
 *
 * Roda a cada partida da API no Render, e por isso é idempotente: usa upsert e
 * não apaga nada que já esteja lá. Quando houver conteúdo de verdade, basta
 * apagar a variável.
 */
/**
 * Nomes das trilhas do catálogo de teste.
 *
 * Cada prática do catálogo guarda só o identificador da trilha a que pertence;
 * a trilha em si virou tabela no F3.6 e precisa existir antes das aulas, senão
 * a chave estrangeira recusa a gravação. Identificador sem nome aqui entra com
 * o próprio identificador como nome, para o professor renomear no painel.
 */
const NOMES_DAS_TRILHAS: Record<string, string> = {
  'TRILHA-MOB-01': 'Mobilidade da coluna',
  ...NOMES_DAS_TRILHAS_DE_DEV,
};

/**
 * Tudo o que vai para o banco de desenvolvimento.
 *
 * O catálogo do motor vem primeiro e intocado: ele é a base dos testes
 * unitários, e conteúdo novo entra pelo `catalogo-de-dev.ts`, ao lado. A
 * concatenação acontece aqui, no único lugar que grava no banco.
 */
const CATALOGO_PARA_O_BANCO = [...CATALOGO_DE_TESTE, ...CATALOGO_DE_DEV];

/**
 * Estrutura fictícia para as práticas de teste (PRA-07).
 *
 * Numa prática de verdade quem divide os minutos é o professor, na ficha do
 * painel: ninguém consegue deduzir da duração quanto tempo de prāṇāyāma uma
 * aula tem. Aqui o catálogo inteiro é inventado, e esta divisão também é —
 * ela existe só para a tela do aluno ter o que mostrar em desenvolvimento.
 */
function estruturaDeTeste(
  modalidade: string,
  duracaoMin: number,
): { tipo: string; minutos: number }[] {
  // Modalidades de uma coisa só não têm divisão que faça sentido.
  const inteiras: Record<string, string> = {
    nidra: 'nidra',
    pranayama: 'pranayama',
    meditacao: 'meditacao',
  };
  const inteira = inteiras[modalidade];
  if (inteira) return [{ tipo: inteira, minutos: duracaoMin }];

  const preparacao = Math.max(2, Math.round(duracaoMin * 0.15));
  const relaxamento = Math.max(2, Math.round(duracaoMin * 0.15));
  const respiracao = duracaoMin >= 30 ? Math.max(2, Math.round(duracaoMin * 0.12)) : 0;
  const asanas = duracaoMin - preparacao - relaxamento - respiracao;

  // Sem minutos para o miolo, a prática é curta demais para dividir.
  if (asanas < 3) return [{ tipo: 'asanas', minutos: duracaoMin }];

  return [
    { tipo: 'preparacao', minutos: preparacao },
    { tipo: 'asanas', minutos: asanas },
    ...(respiracao > 0 ? [{ tipo: 'pranayama', minutos: respiracao }] : []),
    { tipo: 'relaxamento', minutos: relaxamento },
  ];
}

async function main(): Promise<void> {
  const ehProducao = process.env.NODE_ENV === 'production';
  const autorizado = process.env.SEED_CATALOGO_DE_TESTE === '1';

  if (ehProducao && !autorizado) {
    console.log('Seed ignorado: em produção ele só roda com SEED_CATALOGO_DE_TESTE=1.');
    return;
  }

  if (ehProducao) {
    console.warn('ATENÇÃO: gravando o catálogo FICTÍCIO de teste em produção.');
  }

  const prisma = new PrismaService();
  try {
    // As trilhas primeiro: as aulas apontam para elas.
    const aulasPorTrilha = new Map<string, number>();
    for (const conteudo of CATALOGO_PARA_O_BANCO) {
      if (conteudo.trilhaId) {
        aulasPorTrilha.set(conteudo.trilhaId, (aulasPorTrilha.get(conteudo.trilhaId) ?? 0) + 1);
      }
    }

    for (const [id, totalAulas] of aulasPorTrilha) {
      const nome = NOMES_DAS_TRILHAS[id] ?? id;
      await prisma.track.upsert({
        where: { id },
        create: { id, nome, totalAulas },
        update: { nome, totalAulas },
      });
    }

    // O vídeo não vem do catálogo do motor: o `packages/motor` não sabe o que
    // é um arquivo de mídia, e não é aqui que ele vai aprender. A prática de
    // teste recebe a mídia na gravação, que é coisa da API.
    for (const [posicao, conteudo] of CATALOGO_PARA_O_BANCO.entries()) {
      const linha = {
        ...paraLinha(conteudo),
        estrutura: estruturaDeTeste(conteudo.modalidade, conteudo.duracaoMin),
        videoProvedor: 'direto',
        videoId: videoDeTeste(posicao),
      };
      await prisma.content.upsert({ where: { id: linha.id }, create: linha, update: linha });
    }
    // Cursos do Aprender (EDU-01). Mesma natureza: material de desenvolvimento.
    await semearCursos(prisma);

    await semearCozinha(prisma);
    await semearAyurveda(prisma);
    await semearConfigDoMotor(prisma);

    const total = await prisma.content.count();
    const trilhas = await prisma.track.count();
    const cursos = await prisma.course.count();
    const aulas = await prisma.lesson.count();
    console.log(
      `Catálogo de teste no banco: ${total} conteúdos em ${trilhas} trilha(s), ` +
        `${cursos} curso(s) com ${aulas} aulas, ` +
        `${await prisma.recipe.count()} receitas e ` +
        `${await prisma.kitchenLesson.count()} conteudos de cozinha, ` +
        `${await prisma.ayurvedaGuidance.count()} orientacoes e ` +
        `${await prisma.ayurvedaTip.count()} dicas de ayurveda, ` +
        `${await prisma.engineConfigVersion.count()} versoes do motor.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

await main();
