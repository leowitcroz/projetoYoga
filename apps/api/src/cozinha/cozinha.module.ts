import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CozinhaController } from './cozinha.controller.js';
import { CozinhaService } from './cozinha.service.js';

@Module({
  imports: [AuthModule],
  controllers: [CozinhaController],
  providers: [CozinhaService],
})
export class CozinhaModule {}
