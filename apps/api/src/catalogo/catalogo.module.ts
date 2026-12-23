import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { VideoModule } from '../video/video.module.js';
import { CatalogoController } from './catalogo.controller.js';
import { CatalogoService } from './catalogo.service.js';

@Module({
  imports: [AuthModule, VideoModule],
  controllers: [CatalogoController],
  providers: [CatalogoService],
})
export class CatalogoModule {}
