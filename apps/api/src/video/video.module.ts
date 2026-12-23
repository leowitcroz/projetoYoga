import { Module } from '@nestjs/common';
import { ProgressoDeVideoService } from './progresso.service.js';

/**
 * O progresso de vídeo (EDU-07).
 *
 * Módulo sem controlador de propósito: as rotas vivem no Aprender e no
 * Catálogo, junto do conteúdo a que pertencem. Um `/videos/:id` separado daria
 * dois endereços para a mesma aula, e nenhum dos dois saberia sozinho se a
 * pessoa pode vê-la — quem sabe disso é o módulo dono do conteúdo.
 */
@Module({
  providers: [ProgressoDeVideoService],
  exports: [ProgressoDeVideoService],
})
export class VideoModule {}
