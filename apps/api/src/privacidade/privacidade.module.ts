import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrivacidadeController } from './privacidade.controller.js';
import { PrivacidadeService } from './privacidade.service.js';
import { RegistroDeAcessoInterceptor } from './registro-de-acesso.interceptor.js';

@Global()
@Module({
  imports: [AuthModule],
  controllers: [PrivacidadeController],
  providers: [PrivacidadeService, RegistroDeAcessoInterceptor],
  exports: [PrivacidadeService, RegistroDeAcessoInterceptor],
})
export class PrivacidadeModule {}
