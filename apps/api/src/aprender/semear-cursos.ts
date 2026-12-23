import type { PrismaClient } from '../generated/prisma/client.js';
import { videoDeTeste } from '../video/videos-de-teste.js';
import { CURSOS_DE_TESTE } from './cursos-de-teste.js';

/**
 * Põe os cursos de teste no banco (EDU-01 a EDU-04).
 *
 * Esta função existe porque o seed e o teste de ponta a ponta semeavam a mesma
 * coisa com dois blocos de código iguais. Quando as aulas ganharam vídeo, só
 * um dos dois foi atualizado — o mesmo tipo de divergência que já tinha
 * acontecido na Cozinha. Agora há um lugar só.
 *
 * Idempotente: usa `upsert` e não apaga nada.
 */
export async function semearCursos(prisma: PrismaClient) {
  let comVideo = 0;

  for (const curso of CURSOS_DE_TESTE) {
    const { aulas, ...dados } = curso;
    await prisma.course.upsert({
      where: { id: curso.id },
      create: { ...dados, status: 'APROVADO' },
      update: { ...dados, status: 'APROVADO' },
    });

    for (const [posicao, aula] of aulas.entries()) {
      const id = `${curso.id}-A${String(posicao + 1).padStart(2, '0')}`;

      // Aula de leitura não recebe vídeo: o corpo dela é o texto.
      const video =
        aula.tipo === 'texto'
          ? { videoProvedor: null, videoId: null }
          : { videoProvedor: 'direto', videoId: videoDeTeste(comVideo++) };

      const linha = { ...aula, ...video, cursoId: curso.id, ordem: posicao + 1 };
      await prisma.lesson.upsert({ where: { id }, create: { id, ...linha }, update: linha });
    }
  }
}
